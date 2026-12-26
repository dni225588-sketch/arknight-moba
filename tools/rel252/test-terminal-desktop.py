"""Run the unmodified launcher checks on a dedicated, noninteractive Win32 desktop."""
from pathlib import Path
import ctypes as c
from ctypes import wintypes as w
import shutil
import uuid
import sys

root = Path(__file__).resolve().parents[2]
node = shutil.which('node.exe')
assert node
class Startup(c.Structure):
    _fields_ = [('size',w.DWORD),('reserved',w.LPWSTR),('desktop',w.LPWSTR),('title',w.LPWSTR),
                ('dimensions',w.DWORD*7),('flags',w.DWORD),('show',w.WORD),('reserved2',w.WORD),
                ('data',w.LPVOID),('stdin',w.HANDLE),('stdout',w.HANDLE),('stderr',w.HANDLE)]
class Process(c.Structure):
    _fields_ = [('process',w.HANDLE),('thread',w.HANDLE),('pid',w.DWORD),('tid',w.DWORD)]

u=c.WinDLL('user32',use_last_error=True)
k=c.WinDLL('kernel32',use_last_error=True)
def bind(f,ret,*args):
    f.restype=ret
    f.argtypes=args
    return f
create=bind(u.CreateDesktopW,w.HANDLE,w.LPCWSTR,w.LPCWSTR,w.LPVOID,w.DWORD,w.DWORD,w.LPVOID)
close=bind(u.CloseDesktop,w.BOOL,w.HANDLE)
run=bind(k.CreateProcessW,w.BOOL,w.LPCWSTR,w.LPWSTR,w.LPVOID,w.LPVOID,w.BOOL,w.DWORD,
         w.LPVOID,w.LPCWSTR,c.POINTER(Startup),c.POINTER(Process))
wait=bind(k.WaitForSingleObject,w.DWORD,w.HANDLE,w.DWORD)
exitcode=bind(k.GetExitCodeProcess,w.BOOL,w.HANDLE,c.POINTER(w.DWORD))
close_handle=bind(k.CloseHandle,w.BOOL,w.HANDLE)
name='Rel252Test'+uuid.uuid4().hex
# Read objects, write objects, create window/menu. Never switch desktops.
desk=create(name,None,None,0,0x87,None)
if not desk: raise c.WinError(c.get_last_error())
try:
    si=Startup(size=c.sizeof(Startup),desktop=name,flags=1,show=0)
    pi=Process()
    args=c.create_unicode_buffer('"'+node+'" tools/native2520-terminal.cjs')
    if not run(node,args,None,None,False,0x08000000,None,str(root),c.byref(si),c.byref(pi)):
        raise c.WinError(c.get_last_error())
    try:
        if wait(pi.process,420000): raise TimeoutError('Launcher checks')
        code=w.DWORD()
        if not exitcode(pi.process,c.byref(code)): raise c.WinError(c.get_last_error())
        print('Isolated desktop, terminal test exit',code.value)
        sys.exit(code.value)
    finally:
        close_handle(pi.thread)
        close_handle(pi.process)
finally:
    close(desk)
