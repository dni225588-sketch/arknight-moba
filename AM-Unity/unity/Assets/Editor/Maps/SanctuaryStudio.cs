using AshLan;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

public sealed class SanctuaryStudio : EditorWindow
{
    const string Maps = "Assets/Resources/Battlefields/";
    const string Sanctuary = Maps + "sanctuary-forest-185.prefab";
    const string Props = "Assets/CityLandmarks/Sanctuary/Promenade/";

    static readonly string[] MapIds = { "prts-duel149h", "ash-tide-11", "sanctuary-forest-185" };
    static readonly string[] MapNames = { "机关直道", "潮痕遗迹", "圣堂遗迹" };
    static readonly string[] Groups = {
        "Skyline", "Paving", "Promenade", "Orchards", "Riverbanks",
        "Brush", "Landmarks", "Olives", "Cloisters", "DragonCourt", "Handplaced",
        "Procession", "Canal", "Courtyard", "Harbor"
    };
    static readonly string[] GroupNames = {
        "天际线", "铺装", "街道", "果园", "河岸",
        "草丛", "地标", "橄榄树", "回廊", "双岸龙坑", "手工布点",
        "圣堂广场", "河道与浅滩", "庭院花木", "滨水城墙"
    };
    static readonly string[] PropNames = { "街灯", "花钵", "喷泉", "圆殿" };
    static readonly string[] PropFiles = { "Lamp", "Urn", "Fountain", "Rotunda" };
    static readonly int BrushControl = "SanctuaryStudio.Placement".GetHashCode();
    [SerializeField] int propIndex;
    [SerializeField] float yaw, scale = 1;
    Vector2 scroll;
    bool painting;
    GameObject brushPrefab;
    PrefabStage activeStage;
    ArenaRelief relief;

    [MenuItem("LAN/地图工作台")]
    static void Open()
    {
        var window = GetWindow<SanctuaryStudio>("地图工作台");
        window.minSize = new Vector2(285, 320);
        window.Show();
    }

    void OnEnable()
    {
        PrefabStage.prefabStageOpened += StageOpened;
        PrefabStage.prefabStageClosing += StageClosing;
        EditorApplication.playModeStateChanged += PlayModeChanged;
        StageOpened(PrefabStageUtility.GetCurrentPrefabStage());
        LoadBrush();
    }

    void OnDisable()
    {
        SetPainting(false);
        PrefabStage.prefabStageOpened -= StageOpened;
        PrefabStage.prefabStageClosing -= StageClosing;
        EditorApplication.playModeStateChanged -= PlayModeChanged;
    }

    void StageOpened(PrefabStage stage)
    {
        SetPainting(false);
        activeStage = stage != null && stage.assetPath == Sanctuary ? stage : null;
        relief = activeStage?.prefabContentsRoot?.GetComponentInChildren<ArenaRelief>(true);
        Repaint();
    }

    void StageClosing(PrefabStage stage)
    {
        if (stage == activeStage) StageOpened(null);
    }

    void PlayModeChanged(PlayModeStateChange change)
    {
        SetPainting(false);
        Repaint();
    }

    void LoadBrush()
    {
        propIndex = Mathf.Clamp(propIndex, 0, PropFiles.Length - 1);
        brushPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(Props + PropFiles[propIndex] + ".prefab");
        if (brushPrefab == null) SetPainting(false);
    }

    void SetPainting(bool enable)
    {
        if (painting == enable) return;
        painting = enable;
        if (enable) SceneView.duringSceneGui += SceneBrush;
        else SceneView.duringSceneGui -= SceneBrush;
        SceneView.RepaintAll();
        Repaint();
    }

    void OnGUI()
    {
        if (painting && Event.current.type == EventType.KeyDown && Event.current.keyCode == KeyCode.Escape)
        { SetPainting(false); Event.current.Use(); }
        scroll = EditorGUILayout.BeginScrollView(scroll);
        EditorGUILayout.LabelField("地图资源", EditorStyles.boldLabel);
        EditorGUILayout.BeginHorizontal();
        for (int i = 0; i < MapIds.Length; i++)
        {
            if (!GUILayout.Button(MapNames[i], GUILayout.Height(25))) continue;
            var map = AssetDatabase.LoadMainAssetAtPath(MapIds[i]=="ash-tide-11" ?
                "Assets/Resources/AshTide11/Surface.jpg" : Maps + MapIds[i] + ".prefab");
            if (map != null) { Selection.activeObject = map; EditorGUIUtility.PingObject(map); }
        }
        EditorGUILayout.EndHorizontal();
        bool inStage = activeStage != null && PrefabStageUtility.GetCurrentPrefabStage() == activeStage;
        using (new EditorGUI.DisabledScope(EditorApplication.isPlayingOrWillChangePlaymode))
        {
            if (!inStage && GUILayout.Button("编辑圣堂遗迹预制体", GUILayout.Height(28)))
                PrefabStageUtility.OpenPrefab(Sanctuary);
            if (inStage && GUILayout.Button("返回主场景", GUILayout.Height(28)))
            { SetPainting(false); StageUtility.GoToMainStage(); }
        }

        EditorGUILayout.Space();
        EditorGUILayout.LabelField("场景分组", EditorStyles.boldLabel);
        const int columns = 3;
        for (int i = 0; i < Groups.Length; i += columns)
        {
            EditorGUILayout.BeginHorizontal();
            for (int j = i; j < i + columns && j < Groups.Length; j++)
            {
                Transform group = inStage && relief != null ? relief.transform.Find(Groups[j]) : null;
                using (new EditorGUI.DisabledScope(group == null))
                    if (GUILayout.Button(new GUIContent(GroupNames[j], "Relief/" + Groups[j])))
                    {
                        Selection.activeGameObject = group.gameObject;
                        var view = SceneView.lastActiveSceneView;
                        if (view != null) view.FrameSelected();
                    }
            }
            EditorGUILayout.EndHorizontal();
        }

        EditorGUILayout.Space();
        EditorGUILayout.LabelField("手工布点", EditorStyles.boldLabel);
        int next = GUILayout.Toolbar(propIndex, PropNames);
        if (next != propIndex || (brushPrefab == null && Event.current.type == EventType.MouseUp))
        { propIndex = next; LoadBrush(); SceneView.RepaintAll(); }
        yaw = EditorGUILayout.Slider("朝向（度）", yaw, -180f, 180f);
        scale = EditorGUILayout.Slider("缩放", scale, .25f, 3f);
        bool ready = inStage && relief != null && relief.tiles != null && brushPrefab != null
                     && !EditorApplication.isPlayingOrWillChangePlaymode;
        using (new EditorGUI.DisabledScope(!ready))
        {
            if (GUILayout.Button(painting ? "结束布点（Esc）" : "开启布点", GUILayout.Height(30)))
                SetPainting(!painting);
        }
        if (inStage && brushPrefab == null)
            EditorGUILayout.HelpBox("找不到共享预制体：" + Props + PropFiles[propIndex] + ".prefab", MessageType.Warning);
        else if (painting)
            EditorGUILayout.HelpBox("在场景视图单击地表放置。Alt 调整视角，Ctrl+Z 撤销。", MessageType.Info);
        EditorGUILayout.HelpBox("保存预制体并返回主场景后，用 LAN → 重建圣堂街区与投影 更新投影。", MessageType.None);
        EditorGUILayout.EndScrollView();
    }

    void SceneBrush(SceneView view)
    {
        if (!painting || relief == null || brushPrefab == null ||
            PrefabStageUtility.GetCurrentPrefabStage() != activeStage || EditorApplication.isPlayingOrWillChangePlaymode)
        { SetPainting(false); return; }
        var e = Event.current;
        if (e.type == EventType.KeyDown && e.keyCode == KeyCode.Escape)
        { SetPainting(false); e.Use(); return; }
        if (e.alt || Tools.current == Tool.View || GUIUtility.hotControl != 0) return;
        if (e.type != EventType.Layout && e.type != EventType.Repaint &&
            e.type != EventType.MouseMove && e.type != EventType.MouseDown) return;
        if (!relief.Pick(HandleUtility.GUIPointToWorldRay(e.mousePosition), out var point)) return;
        int id = GUIUtility.GetControlID(BrushControl, FocusType.Passive);
        if (e.type == EventType.Layout) HandleUtility.AddDefaultControl(id);
        if (e.type == EventType.MouseMove) view.Repaint();
        if (e.type == EventType.Repaint)
        {
            var bounds = brushPrefab.GetComponent<MeshFilter>().sharedMesh.bounds;
            float radius = Mathf.Max(bounds.extents.x, bounds.extents.z);
            var matrix = Matrix4x4.TRS(point, Quaternion.Euler(0,yaw,0), Vector3.one * scale);
            using (new Handles.DrawingScope(new Color(.1f, .74f, .65f, .97f), matrix))
            {
                Handles.DrawWireDisc(Vector3.zero, Vector3.up, radius);
                Handles.DrawWireCube(bounds.center, bounds.size);
                Handles.DrawLine(Vector3.zero, Vector3.back * (radius + .55f));
            }
        }
        if (e.type == EventType.MouseDown && e.button == 0 && HandleUtility.nearestControl == id)
        {
            Place(relief, brushPrefab, point, yaw, scale, "放置" + PropNames[propIndex]);
            e.Use();
            view.Repaint();
        }
    }

    internal static GameObject Place(ArenaRelief relief, GameObject brushPrefab, Vector3 point,
                                     float yaw, float scale, string label)
    {
        var scene = relief.gameObject.scene;
        Undo.IncrementCurrentGroup();
        int undoGroup = Undo.GetCurrentGroup();
        Undo.SetCurrentGroupName(label);
        Transform group = relief.transform.Find("Handplaced");
        if (group == null)
        {
            var container = new GameObject("Handplaced");
            SceneManager.MoveGameObjectToScene(container, scene);
            group = container.transform;
            group.SetParent(relief.transform, false);
            Undo.RegisterCreatedObjectUndo(container, label);
        }
        var instance = (GameObject)PrefabUtility.InstantiatePrefab(brushPrefab, group);
        instance.transform.SetPositionAndRotation(point, Quaternion.Euler(0, yaw, 0));
        instance.transform.localScale = brushPrefab.transform.localScale * scale;
        PrefabUtility.RecordPrefabInstancePropertyModifications(instance.transform);
        Undo.RegisterCreatedObjectUndo(instance, label);
        Undo.CollapseUndoOperations(undoGroup);
        EditorSceneManager.MarkSceneDirty(scene);
        return instance;
    }
}
