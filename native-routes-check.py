"""Exercise Main.java's real routing and model validation in a JVM with in-memory HTTPS."""
from pathlib import Path
import subprocess
import tempfile

src = Path(__file__).with_name("Main.java").read_text("utf8")


def part(begin, end):
    start = src.index(begin)
    return src[start:src.index(end, start)]


model = part(" static final class LocalAI", "  static final Object inference")
# Three bytes with a known checksum replace the 1 GB model in this isolated test.
model = model.replace("1117320736L", "3L").replace(
    "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e",
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
model += "  static void stop(){}\n }\n"
methods = (
    part(" static boolean safePath", " WebResourceResponse reply")
    + part(" static boolean safeHttps", " void web(")
    + part(" static boolean isAllowedDownloadUri", " void download(")
    + part(" static boolean isAllowedGithubImage", " static boolean isAllowedProjectImage")
    + part(" android.net.ConnectivityManager connectivity", " volatile boolean networkPrimed")
)
raw = part(' else if(p.matches("/raw/', ' else if(p.equals("/translate"')
code = r'''
import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;

class NativeRoutes {
 static final String UA="test";
 static class android {
  static class net {
   static class Network {}
   static class NetworkCapabilities {
    static final int TRANSPORT_VPN=4;
    boolean vpn;
    boolean hasTransport(int n){return vpn&&n==TRANSPORT_VPN;}
   }
   static class LinkProperties { Object http;Object getHttpProxy(){return http;} }
   static class ConnectivityManager {
    Network net=new Network();
    NetworkCapabilities caps=new NetworkCapabilities();
    LinkProperties links=new LinkProperties();
    Object proxy;
    Network getActiveNetwork(){return net;}
    NetworkCapabilities getNetworkCapabilities(Network n){return caps;}
    LinkProperties getLinkProperties(Network n){return links;}
    Object getDefaultProxy(){return proxy;}
   }
  }
 }
 static class Uri {
  URI u;
  Uri(String s){u=URI.create(s);}
  String getScheme(){return u.getScheme();}
  String getHost(){return u.getHost();}
  int getPort(){return u.getPort();}
  String getUserInfo(){return u.getUserInfo();}
  String getEncodedAuthority(){return u.getRawAuthority();}
  String getPath(){return u.getPath();}
  String getLastPathSegment(){String p=getPath();return p.substring(p.lastIndexOf('/')+1);}
  public String toString(){return u.toString();}
 }
 static class Context {
  File getNoBackupFilesDir(){return new File(".");}
  String nativeLibraryDir=".";
  Context getContentResolver(){return this;}
  Context getApplicationInfo(){return this;}
  InputStream openInputStream(Uri u){return null;}
 }
 static class WebResourceResponse {
  String result;
  WebResourceResponse(String mime,String encoding,InputStream in)throws Exception{
   result=new String(in.readAllBytes(),encoding);
  }
 }
 static final AtomicInteger mirrors=new AtomicInteger();
 static volatile boolean direct, corrupt, redirect;
 static class Fake extends HttpURLConnection {
  boolean closed;
  Fake(URL u){super(u);}
  public boolean usingProxy(){return false;}
  public void connect(){}
  public void disconnect(){closed=true;}
  public String getHeaderField(String key){return "Location".equals(key)?LocalAI.URLS[1]:null;}
  public long getContentLengthLong(){return 3;}
  public int getResponseCode(){
   if(getInstanceFollowRedirects()||getRequestProperty("Authorization")!=null)throw new AssertionError();
   switch(url.getHost()){
    case "huggingface.co":return redirect?302:direct?200:503;
    case "raw.githubusercontent.com":return direct?200:404;
    case "translate.googleapis.com":return 503;
    case "cdn.jsdelivr.net":
    case "hf-mirror.com":return 200;
    default:throw new AssertionError(url.getHost());
   }
  }
  public InputStream getInputStream(){return new ByteArrayInputStream((corrupt?"bad":"abc").getBytes());}
 }
 static void check(boolean ok){if(!ok)throw new AssertionError();}
 static void install(Context ctx,Uri file,String error)throws Exception{
  LocalAI.start(ctx,file);
  for(int n=0;n<500&&LocalAI.progress>=0;n++)Thread.sleep(10);
  check(LocalAI.progress==-1&&LocalAI.errorCode.equals(error));
  check(LocalAI.ready(ctx)==error.isEmpty()&&!new File("ai.part").exists());
  LocalAI.remove(ctx);
  check(!LocalAI.ready(ctx)&&LocalAI.errorCode.isEmpty());
 }
 public static void main(String[] args)throws Exception {
  URL.setURLStreamHandlerFactory(protocol->new URLStreamHandler(){
   protected URLConnection openConnection(URL url){
    if(!"https".equals(protocol))throw new AssertionError();
    if("hf-mirror.com".equals(url.getHost())||"cdn.jsdelivr.net".equals(url.getHost()))mirrors.incrementAndGet();
    return new Fake(url);
   }
  });
  new NativeRoutes().run();
 }
 void run()throws Exception {
  check(activeProxyHint()==null);
  connectivity=new android.net.ConnectivityManager();
  check(activeProxyHint()==false);
  connectivity.caps.vpn=true;check(activeProxyHint()==true);
  connectivity.caps.vpn=false;connectivity.links.http=new Object();check(activeProxyHint()==true);
  connectivity.links.http=null;connectivity.proxy=new Object();check(activeProxyHint()==true);
  connectivity.net=null;check(activeProxyHint()==null);
  LocalAI.rawDirectOk=true;LocalAI.googleDirectOk=false;
  LocalAI.invalidateNetworkProbe();check(LocalAI.rawDirectOk==null&&LocalAI.googleDirectOk==null);
  System.out.println("PASS proxy hint: no network, direct, VPN, link and system proxy, reachability reset");
  Context ctx=new Context();
  Uri image=new Uri("https://cdn.jsdelivr.net/gh/a/b@main/icon.png");
  Uri original=new Uri("https://raw.githubusercontent.com/a/b/main/icon.png");
  Locale.setDefault(Locale.CHINA);TimeZone.setDefault(TimeZone.getTimeZone("Asia/Shanghai"));
  for(Boolean consent:new Boolean[]{null,false}){
   if(consent!=null)LocalAI.setMirrorAllowed(consent);
   LocalAI.rawDirectOk=false;
   check(!LocalAI.isMirrorNeeded()&&!isAllowedGithubImage(image)&&isAllowedGithubImage(original));
   check(Arrays.equals(LocalAI.pickRouteOrder(),new int[]{0}));
   check(readme("/raw/a/b").result.isEmpty());
   install(ctx,null,"download");
   redirect=true;install(ctx,null,"download");redirect=false;
   check(mirrors.get()==0);
  }
  System.out.println("PASS no consent and explicit denial: zero mirror requests for probes, model, redirects, README, images");
  LocalAI.setMirrorAllowed(true);
  check(LocalAI.isMirrorNeeded()&&isAllowedGithubImage(image));
  check(!isAllowedGithubImage(new Uri("https://cdn.jsdelivr.net/npm/project/index.js")));
  check(readme("/raw/a/b").result.equals("abc")&&mirrors.get()>0);
  install(ctx,null,"");
  Fake stream=new Fake(new URL(LocalAI.URLS[1]));
  LocalAI.source="mirror_main";LocalAI.activeModelConn=stream;
  LocalAI.setMirrorAllowed(false);
  check(stream.closed&&!isAllowedGithubImage(image));
  LocalAI.activeModelConn=null;LocalAI.source="";
  System.out.println("PASS explicit consent enables README, images and model fallback, revocation disconnects active mirror");
  Locale.setDefault(Locale.FRANCE);TimeZone.setDefault(TimeZone.getTimeZone("Europe/Paris"));
  LocalAI.setMirrorAllowed(true);
  direct=true;
  int before=mirrors.get();
  check(LocalAI.pickRouteOrder()[0]==0&&readme("/raw/a/b").result.equals("abc"));
  install(ctx,null,"");
  check(mirrors.get()==before);
  LocalAI.setMirrorAllowed(false);corrupt=true;
  install(ctx,null,"checksum");install(ctx,original,"import");
  check(mirrors.get()==before);
  System.out.println("PASS overseas direct first, SHA mismatch and missing import give stable error codes and no installed file");
  check(isAllowedDownloadUri(new Uri("https://github.com/a/b/releases/download/v1/a.apk")));
  for(String bad:new String[]{"http://github.com/a","https://other.example/","https://github.com:8888/a","https://x@github.com/a"})
   check(!isAllowedDownloadUri(new Uri(bad)));
  check(sanitizeDlName(original,"..").equals("download"));
  check(sanitizeDlName(original,"a".repeat(280)+".apk").length()==240);
  check(sanitizeDlName(original,"a/b.zip").equals("a_b.zip"));
  System.out.println("PASS download URL and filename checks");
 }
 WebResourceResponse readme(String p)throws Exception{
  if(false)throw new AssertionError();
''' + raw + '\n throw new AssertionError();\n }\n' + model + methods + '}\n'

with tempfile.TemporaryDirectory() as folder:
    Path(folder, "NativeRoutes.java").write_text(code, "utf8")
    subprocess.run(["java", "-Dfile.encoding=UTF-8", "NativeRoutes.java"], cwd=folder, check=True)
