using System;
using System.Collections.Generic;
using AshLan;
using UnityEngine;

// Run with -batchmode -force-d3d11 -executeMethod TideMapsSmoke.Run.
public static class TideMapsSmoke
{
    public static void Run()
    {
        if(!Application.isBatchMode)throw new InvalidOperationException("Use batch mode");
        var failures=new List<string>();
        void Probe(Action check)
        {
            string name=check.Method.DeclaringType.Name;
            try
            {
                check();
                Debug.Log("MAP_CHECK_PASS "+name);
            }
            catch(Exception e)
            {
                failures.Add(name);
                Debug.LogError("MAP_CHECK_FAIL "+name+" "+e);
            }
        }
        Probe(JungleSitesSmoke.Run);
        Probe(ArenaCoverP0Smoke.Run);
        Probe(ArenaAtmosphereSmoke.Run);
        Probe(WardInteractionP0Smoke.Run);
        if(failures.Count>0)throw new InvalidOperationException("Failed maps checks: "+string.Join(", ",failures));
        Debug.Log("TIDE_MAPS_PASS");
    }
}
