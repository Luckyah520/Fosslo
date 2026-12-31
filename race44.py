from pathlib import Path
import subprocess,tempfile
src=Path('Main.java').read_text('utf8')
model=src[src.index(' static final class LocalAI'):src.index(' WebResourceResponse aiRoute')]
# Exercise the real import/cancel/delete code on a tiny fixture, with a barrier at rename.
model=model.replace('1117320736L','3L').replace('6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e','ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad').replace('tmp.renameTo(dst)','delayedRename(tmp,dst)')
code="""import java.io.*;
import java.net.*;
import java.util.concurrent.*;
public class Race44{
 static final String UA="test";
 static CountDownLatch entered=new CountDownLatch(1),release=new CountDownLatch(1);
 static boolean delayedRename(File tmp,File dst)throws Exception{
  entered.countDown();release.await(4,TimeUnit.SECONDS);return tmp.renameTo(dst);
 }
 static class Uri{}
 // JVM stand-ins for the Android hardware services read by LocalAI.
 static class Build{static String[] SUPPORTED_ABIS={"arm64-v8a"};}
 static class android {
  static class app {
   static class ActivityManager{
    static class MemoryInfo{long totalMem;}
    int ramMB=8192;
    boolean low;
    void getMemoryInfo(MemoryInfo info){info.totalMem=ramMB*1024L*1024L;}
    boolean isLowRamDevice(){return low;}
   }
  }
 }
 static class Context{
  static final String ACTIVITY_SERVICE="activity";
  final android.app.ActivityManager manager=new android.app.ActivityManager();
  Object getSystemService(String name){return ACTIVITY_SERVICE.equals(name)?manager:null;}
  File getNoBackupFilesDir(){return new File(".");}
  String nativeLibraryDir=".";
  Context getApplicationInfo(){return this;}
  Context getContentResolver(){return this;}
  InputStream openInputStream(Uri u){return new ByteArrayInputStream(new byte[]{97,98,99});}
 }
 public static void main(String[]args)throws Exception{
  String[] parsed=LocalAI.parseBatch("<<<3>>>third<<<1>>>first<<<2>>>bad<<<2>>>duplicate",4);
  if(!java.util.Arrays.equals(parsed,new String[]{"first","","third",""}))throw new AssertionError("batch mapping");
  System.out.println("PASS out-of-order, duplicate and missing batch markers");
  Context c=new Context();
  if(!LocalAI.isArm64()||!"high".equals(LocalAI.deviceTier(c)))throw new AssertionError("arm64 / high");
  c.manager.low=true;
  if(!"low".equals(LocalAI.deviceTier(c)))throw new AssertionError("low RAM flag");
  c.manager.low=false;
  c.manager.ramMB=6144;
  if(!"mid".equals(LocalAI.deviceTier(c)))throw new AssertionError("mid");
  c.manager.ramMB=4096;
  if(!"low".equals(LocalAI.deviceTier(c)))throw new AssertionError("low");
  System.out.println("PASS RAM tiers and low-memory override");
  LocalAI.start(c,new Uri());
  if(!entered.await(5,TimeUnit.SECONDS))throw new AssertionError(LocalAI.error);
  Thread deletion=new Thread(()->LocalAI.remove(c));deletion.start();
  deletion.join(250);release.countDown();deletion.join(2000);
  for(int i=0;i<500&&LocalAI.progress>=0;i++)Thread.sleep(5);
  if(deletion.isAlive()||LocalAI.ready(c)||new File("ai.part").exists())throw new AssertionError("deleted model returned");
  LocalAI.start(c,new Uri());
  for(int i=0;i<500&&LocalAI.progress>=0;i++)Thread.sleep(5);
  if(!LocalAI.ready(c))throw new AssertionError("reimport failed");
  LocalAI.remove(c);
  System.out.println("PASS concurrent import/delete and fresh reimport");
 }
"""+model+"}"
with tempfile.TemporaryDirectory() as temp:
 def run(*args):subprocess.run(args,cwd=temp,check=True)
 Path(temp,'Race44.java').write_text(code,'utf8')
 run('javac','-encoding','UTF-8','--release','8','Race44.java')
 run('java','Race44')
 if __import__('sys').argv[1:]==['--device']:
  root=Path.cwd();adb=str(root/'platform-tools/adb.exe')
  run('java','-cp',str(root/'bt/android-15/lib/d8.jar'),'com.android.tools.r8.D8','--min-api','28','--lib',str(root/'sdk/android-35/android.jar'),*[str(x) for x in Path(temp).glob('*.class')])
  folder='/data/local/tmp/gs44_'+Path(temp).name
  run(adb,'shell','mkdir',folder)
  try:
   run(adb,'push','classes.dex',folder+'/classes.dex')
   run(adb,'shell','cd '+folder+' && chmod 444 classes.dex && dalvikvm -cp classes.dex Race44')
  finally:
   run(adb,'shell','cd '+folder+' && rm -f classes.dex ai.part qwen25-15b-q4.gguf && rmdir '+folder)
