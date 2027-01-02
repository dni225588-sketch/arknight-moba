using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        Coroutine deployment;
        GameObject loadingRoot;
        AsyncInstantiateOperation<ArenaArt> loadingArena;
        Unit openingOperator;
        bool openingOverlay;

        void ReleaseDeploymentArt()
        {
            openingOperator=null;
            openingOverlay=false;
            if (loadingArena!=null && !loadingArena.isDone) loadingArena.Cancel();
            loadingArena=null;
            if (loadingRoot!=null) Battlefield.DestroyOwned(loadingRoot);
            loadingRoot=null;
        }

        // A disabled parent keeps renderers, colliders and markers out of the
        // current scene until the authoritative map agrees with the selection.
        void StageArena(GameObject asset)
        {
            if (asset==null || !asset.TryGetComponent<ArenaArt>(out var prefab)) return;
            loadingRoot=new GameObject("Deploying arena");
            loadingRoot.SetActive(false);
            loadingArena=UnityEngine.Object.InstantiateAsync(prefab,loadingRoot.transform);
        }

        static IEnumerator PreparePickingMeshes(GameObject prefab,System.Threading.Tasks.Task roster)
        {
            // Cook small picking meshes in slices while the VM is busy.
            // The meshes keep their authored collision options and shape.
            var relief=prefab==null?null:prefab.GetComponentInChildren<ArenaRelief>(true);
            if (relief?.tiles!=null)
            {
                double start=Time.realtimeSinceStartupAsDouble;
                foreach (var tile in relief.tiles)
                {
                    if (roster.IsCompleted) break;
                    var mesh=tile==null?null:tile.sharedMesh;
                    if (mesh==null || !mesh.isReadable) continue;
                    Physics.BakeMesh(mesh.GetInstanceID(),tile.convex,tile.cookingOptions);
                    if (Time.realtimeSinceStartupAsDouble-start<.0015) continue;
                    yield return null;
                    start=Time.realtimeSinceStartupAsDouble;
                }
            }
        }

        void LaunchDeployment(bool trial, bool fromDraft=false, bool duke=false)
        {
            if (frontTransition || deployment!=null || battlefield!=null || room!=null || nativeRoom!=null) return;
            media?.StopSelection();
            // Keep the local augment choice out of trials, training and room launches.
            options.hexMode=options.hexMode && !trial && !options.training && !options.draft &&
                options.scrim==null && DesktopHexMap;
            if(options.hexMode)HexCatalog254.Load();
            options.trial=trial;
            options.dukeTrial=trial && duke;
            if(trial)
            {
                RememberPracticeSelection();
                options.training=options.draft=false;
                options.map="prts-duel149h";
                options.team="A";
                options.scrim=null;
            }
            frontTransition=true;
            loadStage="正在连接本地作战终端";
            loadFraction=.05f;
            notice="";
            deployment=StartCoroutine(RunDeployment(PrepareDeployment(fromDraft)));
        }

        void CancelDeployment()
        {
            ReleaseDeploymentArt();
            if (deployment==null) return;
            StopCoroutine(deployment);
            deployment=null;
            frontTransition=false;
        }

        IEnumerator RunDeployment(IEnumerator work)
        {
            // Even a cached deployment must leave the button's IMGUI event first.
            yield return null;
            while (true)
            {
                try { if (!work.MoveNext()) break; }
                catch (Exception e)
                {
                    deployment=null;
                    frontTransition=false;
                    CloseLocal();
                    notice="部署失败，已返回大厅。"+e.Message;
                    Debug.LogException(e);
                    yield break;
                }
                yield return work.Current;
            }
            ReleaseDeploymentArt();
            deployment=null;
            frontTransition=false;
        }

        IEnumerator PrepareDeployment(bool fromDraft)
        {
            if (localMatch==null)
            {
                localMatch=new EmbeddedMatch(true, true, matchSettings);
                while (!localMatch.Ready.IsCompleted) yield return null;
                localMatch.Ready.GetAwaiter().GetResult();
                ConfigureCatalog();
            }
            if (options.draft && !options.trial && !fromDraft)
            {
                // Draft completion re-enters this path with the confirmed seats.
                SetDraft(BeginSelectedDraft());
                yield break;
            }
            loadFraction=.35f;
            loadStage="正在部署双方阵容";
            bool solo=(PcSettingsSupported || Application.isMobilePlatform) && room==null && nativeRoom==null &&
                playingReplay==null && !connected;
            if (!localMatch.CanSchedule) { BeginLocal(solo); yield break; }

            var begin=localMatch.ScheduleBegin(options,solo);
            // The match thread is generating the roster. Use that time to
            // prepare only the known 5v5 arena before attaching it to a field.
            var assets=new List<ResourceRequest>();
#if UNITY_STANDALONE_WIN
            if(!TouchInterface)EmoteArt.Warm(assets);
#endif
            assets.Add(Resources.LoadAsync<Shader>(BattleEffectPool.ShaderPath));
            const string sanctuary="sanctuary-forest-185";
            if (options.map==sanctuary && !options.trial)
            {
                var asset=Resources.LoadAsync<GameObject>("Battlefields/"+sanctuary);
                if (!asset.isDone) yield return asset;
                var prefab=asset.asset as GameObject;
                StageArena(prefab);
                var tiles=PreparePickingMeshes(prefab,begin);
                while (tiles.MoveNext()) yield return tiles.Current;
            }
            while (!begin.IsCompleted) yield return null;
            var (map,view)=begin.GetAwaiter().GetResult();
            loadFraction=.70f;
            loadStage="正在准备战场与干员";
            // Preload the public lineup once per distinct hero. A roster seat
            // supplies an asset key only. Spawn exclusively from visible units below.
            if(map.id==MapData.TideId)
            {
                assets.Add(Resources.LoadAsync<Texture2D>(MapData.TideChart));
                assets.Add(Resources.LoadAsync<Texture2D>("AshTide11/Surface"));
                assets.Add(Resources.LoadAsync<Texture2D>("AshTide11/MoonGrass"));
                assets.Add(Resources.LoadAsync<Texture2D>("AshTide11/Waterline"));
                assets.Add(Resources.LoadAsync<Mesh>("AshTide11/MarineCanopy"));
                assets.Add(Resources.LoadAsync<GameObject>("Relief/Tideworks"));
            }
            else if (loadingArena==null && !string.IsNullOrEmpty(map.id) && !map.id.StartsWith("custom-",StringComparison.Ordinal))
                assets.Add(Resources.LoadAsync<GameObject>("Battlefields/"+map.id));
            var heroes=new HashSet<string>();
            void QueueHero(string hero)
            {
                if (string.IsNullOrEmpty(hero) || !heroes.Add(hero)) return;
                assets.Add(Resources.LoadAsync<GameObject>("Operators/"+hero));
                assets.Add(Resources.LoadAsync<TextAsset>("Actors/"+hero));
            }
            foreach (var unit in view.units)
            {
                if (unit.kind!="hero") continue;
                QueueHero(unit.hero);
                if (unit.id==LocalId)
                {
                    media.QueueDockIcons(assets,unit.hero,options.summons);
                    openingOperator=unit;
                }
            }
            if (view.roster!=null)
                foreach (var seat in view.roster) QueueHero(seat?.hero);
            for (int i=0;i<assets.Count;i++)
            {
                if (assets[i].isDone) continue;
                loadFraction=.70f+.13f*i/assets.Count;
                yield return assets[i];
            }
            loadFraction=.83f;
            ArenaArt prepared=null;
            if (loadingArena!=null && map.id==sanctuary && (map.unityJungle==MapData.SanctuaryLayout || map.GrandSanctuary))
            {
                if (!loadingArena.isDone) yield return loadingArena;
                var result=loadingArena.Result;
                if (result!=null && result.Length>0 && result[0]!=null && result[0].mapId==map.id) prepared=result[0];
            }
            // Set up the fog material and camera before the terrain renderers
            // are enabled. Avoid combining their first draw with scene creation.
            if (prepared!=null) prepared.gameObject.SetActive(false);
            double setupStart=Time.realtimeSinceStartupAsDouble;
            PrepareLocalField(map,prepared);
            ReleaseDeploymentArt();
            battlefield.PrepareCamera(view,LocalId);
            if (prepared!=null)
            {
                if (Time.realtimeSinceStartupAsDouble-setupStart>=.004) yield return null;
                prepared.gameObject.SetActive(true);
            }
            loadFraction=.86f;
            loadStage="正在同步战斗状态";
            yield return null;
            double sliceStart=Time.realtimeSinceStartupAsDouble;
            battlefield.PrepareEffects();
            if (heroes.Contains("ines")) battlefield.PrepareUnitArt("Units/inesSentry");
            if (Time.realtimeSinceStartupAsDouble-sliceStart>=.004)
            {
                yield return null;
                sliceStart=Time.realtimeSinceStartupAsDouble;
            }
            // Resolve the metadata while the loading screen is still up.
            // Loading a prefab alone leaves parsing and skill setup until reveal.
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            var epicWarmup=battlefield.PrepareEpics258();
            while(epicWarmup.MoveNext())
            {
                if(Time.realtimeSinceStartupAsDouble-sliceStart<.003)continue;
                yield return null;
                sliceStart=Time.realtimeSinceStartupAsDouble;
            }
#endif
            foreach(var hero in heroes)
            {
                battlefield.PrepareHeroArt(hero);
                if(Time.realtimeSinceStartupAsDouble-sliceStart<.003)continue;
                yield return null;
                sliceStart=Time.realtimeSinceStartupAsDouble;
            }
            loadFraction=.91f;
            foreach (var unit in view.units)
            {
                if (unit.kind!="hero" || !unit.alive) continue;
                battlefield.PrepareHero(unit,options.team);
                if (Time.realtimeSinceStartupAsDouble-sliceStart<.004) continue;
                yield return null;
                sliceStart=Time.realtimeSinceStartupAsDouble;
            }
            loadFraction=.95f;
            loadStage="正在准备战斗界面";
            sliceStart=Time.realtimeSinceStartupAsDouble;
            CommitLocalView(view);
            // Leave expensive first sync and first label layout on separate
            // frames. Never wait for a repaint in a minimized game window.
            if (Time.realtimeSinceStartupAsDouble-sliceStart>=.004) yield return null;
            loadFraction=.99f;
            openingOverlay=true;
            yield return null;
            loadFraction=1;
        }
    }
}
