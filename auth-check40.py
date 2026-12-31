"""Run actual request construction against in-memory connections. No network or credentials."""
from pathlib import Path
import subprocess,tempfile
src=Path('Main.java').read_text('utf8')
def part(start,stop):
 i=src.index(start);return src[i:src.index(stop,i)]
star=part(' WebResourceResponse handleStar(', ' volatile String stagedBackupJson=')
auth_sec=part(' volatile String stagedBackupJson=', ' void notifyUser(')
public=part(' HttpURLConnection publicApi(', ' // Unauthenticated public Atom')
assert src.count('"Authorization"')==star.count('"Authorization"')+auth_sec.count('"Authorization"') and star.count('"Authorization"')==1
assert src.count('stored("session")')==star.count('stored("session")')+auth_sec.count('stored("session")') and star.count('stored("session")')==1
assert '/graphql' not in src and 'setAcceptCookie(false)' in src and 'session(null)' not in src
assert 'if(!sp.contains("data")||!sp.contains("slot"))' in src
html=Path('assets/index.html').read_text('utf8')
assert 'if(!isSyncGist(g))continue' in src and 'Boolean.FALSE.equals(g.opt("public"))' in src and "if(!e?.isTrusted||busy)return" in html
route='if(p.equals("/account/starred"))return accountStarred(u,r.getMethod(),slot);'
assert src.index('get("X-Browse")')<src.index('get("X-Star-Slot")',src.index('get("X-Browse")'))<src.index(route)
for text in ["'/user'","'/stars'","'/public/'","syncStars(","accountPause","/graphql","load(page,cursor)"]:
 assert text not in html,text
assert 'gitbrowse://account/link' in html and '{linkAccount();return true;}' in src
assert all(item not in html+src for item in ['/account/save','X-Token','tokenPasteSheet'])
assert 'FLAG_SECURE' in src and 'if(status!=200)' in src
listing=part(' static org.json.JSONObject publicStar(', ' static boolean isSyncGist(')
assert listing.count('stored("session")')==listing.count('"Authorization"')==1
code=part(' int verifyCandidate(', ' static final class NativeText')+part(' static boolean safePath' ,' WebResourceResponse reply')+public+star+listing
code=code.replace('org.json.JSONObject','Row').replace('org.json.JSONArray','Rows').replace('org.json.JSONException','InvalidJson').replace('new URL("https://api.github.com"+path).openConnection()','record(path)')
source=r'''
import java.net.*;
import java.io.*;
class Main {
 static final String UA="mock";
 // Fixture objects stand in for Android's org.json. No external test dependency.
 static class InvalidJson extends Exception {}
 static class Row {
  java.util.Map<String,Object> fields=new java.util.LinkedHashMap<>();
  Row put(String n,Object val){fields.put(n,val);return this;}
  Object opt(String n){return fields.get(n);}
  boolean has(String n){return fields.containsKey(n);}
  String optString(String n,String def){return has(n)?String.valueOf(opt(n)):def;}
  int optInt(String n,int def){return opt(n) instanceof Integer?(Integer)opt(n):def;}
  Rows optJSONArray(String n){return opt(n) instanceof Rows?(Rows)opt(n):null;}
  public String toString(){return fields.toString();}
 }
 static class Rows extends java.util.ArrayList<Object> {
  Rows(){}
  Rows(String s)throws InvalidJson{if(!"fixture".equals(s))throw new InvalidJson();addAll(fixture);}
  int length(){return size();}
  Object opt(int i){return get(i);}
  Rows put(Object o){add(o);return this;}
  Row getJSONObject(int i)throws InvalidJson{if(!(get(i) instanceof Row))throw new InvalidJson();return (Row)get(i);}
 }
 static Rows fixture=new Rows();
 static String slot="current",key="mock";
 static boolean data=true;
 static class WebResourceResponse {
  String body;boolean noStore;
  WebResourceResponse(String s){body=s;}
  void setResponseHeaders(java.util.Map<String,String> h){noStore="no-store".equals(h.get("Cache-Control"));}
 }
 static class Uri {String on;Uri(String x){on=x;} String getQueryParameter(String q){return on;} String getEncodedQuery(){return on;} }
 static class Fake extends HttpURLConnection {
  Fake(String p)throws Exception{super(new URL("https://example.invalid"+p));}
  public boolean usingProxy(){return false;}
  boolean closed;
  public void disconnect(){closed=true;}
  public void connect(){throw new AssertionError();}
  static int response=403;
  static String body="fixture";
  static boolean changeSession;
  public InputStream getInputStream()throws IOException{
   if(response!=200)throw new AssertionError();
   if(changeSession)slot="changed";
   return new ByteArrayInputStream(body.getBytes("UTF-8"));
  }
  public int getResponseCode()throws IOException{if(response==0)throw new IOException();return response;}
  public OutputStream getOutputStream(){return new ByteArrayOutputStream();}
 }
 Fake last;int count=0,reads=0;
 Fake record(String p)throws IOException{count++;try{return last=new Fake(p);}catch(Exception e){throw new IOException(e);}}
 Main getSharedPreferences(String n,int mode){return this;}
 String getString(String n,String d){return slot;}
 boolean contains(String n){return "data".equals(n)&&data;}
 String stored(String n){reads++;return key;}
 Row rateError(HttpURLConnection h,int code,String n){if(!n.equals("star"))throw new AssertionError();return null;}
 WebResourceResponse reply(String s){return new WebResourceResponse(s);}
 void check(boolean ok){if(!ok)throw new AssertionError();}
 String list(String query,String method,String id)throws Exception{
  WebResourceResponse result=accountStarred(new Uri(query),method,id);
  if(result.body.contains("items="))check(result.noStore);
  return result.body;
 }
 void checkStarred()throws Exception{
  int before=count,prev=reads;
  for(String stale:new String[]{"old","",null})check(list("page=1","GET",stale).equals("{\"status\":401}"));
  data=false;check(list("page=1","GET",slot).equals("{\"status\":401}"));data=true;
  for(String bad:new String[]{null,"","page=0","page=-1","page=01","page=1&page=2","page=1&sort=id","page=100000","page=%31"})
   check(list(bad,"GET",slot).equals("{\"status\":400}"));
  check(list("page=1","POST",slot).equals("{\"status\":405}"));
  check(reads==prev&&count==before);
  key="";check(list("page=1","GET",slot).equals("{\"status\":401}")&&count==before);key="mock";
  for(int status:new int[]{0,301,401,403,429,500}){
   Fake.response=status;
   check(list("page=1","GET",slot).equals("{\"status\":"+status+"}")&&last.closed);
  }
  Fake.response=200;
  Row hidden=new Row().put("full_name","private/repo").put("private",true);
  fixture.put(hidden).put(new Row().put("full_name","missing/flag"))
   .put(new Row().put("private","false").put("full_name","string/flag"))
   .put(new Row().put("private",false).put("visibility","internal").put("full_name","inside/repo"))
   .put(new Row().put("private",false).put("full_name","bad/.."))
   .put(new Row().put("private",false).put("visibility","public").put("full_name","abc/repo")
    .put("description","test").put("language","Java").put("stargazers_count",17).put("owner","ignored")
    .put("topics",new Rows().put("android").put("bad topic").put(1)));
  check(list("page=100","GET",slot).equals("{status=200, items=[{full_name=abc/repo, description=test, language=Java, topics=[android], stargazers_count=17, private=false}], more=false}"));
  check(last.getURL().getFile().equals("/user/starred?sort=created&direction=desc&per_page=100&page=100"));
  check("GET".equals(last.getRequestMethod())&&"Bearer mock".equals(last.getRequestProperty("Authorization")));
  check(!last.getInstanceFollowRedirects()&&!last.getUseCaches()&&last.closed);
  Fake.changeSession=true;
  check(list("page=1","GET",slot).equals("{\"status\":401}"));
  Fake.changeSession=false;slot="current";
  fixture.clear();for(int i=0;i<100;i++)fixture.put(hidden);
  check(list("page=1","GET",slot).equals("{status=200, items=[], more=true}"));
  fixture.put(hidden);check(list("page=1","GET",slot).equals("{\"status\":502}"));
  fixture.clear();check(list("page=2","GET",slot).equals("{status=200, items=[], more=false}"));
  Fake.body="invalid";check(list("page=1","GET",slot).equals("{\"status\":502}"));
  Fake.body="x".repeat(4194305);check(list("page=1","GET",slot).equals("{\"status\":413}")&&last.closed);
  System.out.println("PASS starred pages: session change, route, privacy, pagination, status, offline, malformed and oversized responses");
 }
 void run()throws Exception{
  for(String path:new String[]{"/search/repositories?q=test","/repos/a/b","/repos/a/b/contents","/repos/a/b/issues","/repos/a/b/releases","/rate_limit"}){
   HttpURLConnection h=publicApi(path,"test");
   check(h.getRequestProperty("Authorization")==null&&!h.getInstanceFollowRedirects());
  }
  for(int status:new int[]{200,401,403,0}){
   Fake.response=status;
   check(verifyCandidate("candidate")==status&&last.getURL().getPath().equals("/user"));
   check("Bearer candidate".equals(last.getRequestProperty("Authorization"))&&!last.getInstanceFollowRedirects());
  }
  Fake.response=403;
  int before=count;
  for(String stale:new String[]{"old","",null})handleStar(new Uri(null),"/star-state/a/b","GET",stale);
  try{handleStar(new Uri("1"),"/star/a/b","GET","current");throw new AssertionError();}catch(IOException expected){}
  check(reads==0&&before==count);
  for(String method:new String[]{"GET","PUT","DELETE"}){
   boolean read=method.equals("GET");
   handleStar(new Uri(method.equals("PUT")?"1":"0"),(read?"/star-state/":"/star/")+"a/b",read?"GET":"POST","current");
   check(last.getURL().getPath().equals("/user/starred/a/b")&&method.equals(last.getRequestMethod()));
   check("Bearer mock".equals(last.getRequestProperty("Authorization"))&&!last.getInstanceFollowRedirects());
  }
  check(count==before+3&&reads==3);
  checkStarred();
  System.out.println("PASS: 6 public routes, 3 stale/missing slots, invalid method, 3 explicit Star operations, no 403 retry");
 }
 public static void main(String[] args)throws Exception{new Main().run();}
''' +code+'\n}'
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'Main.java'
 p.write_text(source,encoding='utf8')
 subprocess.run(['java',str(p)],check=True)

# Exercise the actual Gist eligibility predicate using fixture metadata only.
guard=part(' static boolean isSyncGist(', ' String findSyncGistId(').replace("org.json.JSONObject","Fixture")
harness=r'''
class GistTest {
 static class Fixture {
  Object visible;
  String desc="Fosslo Sync Backup (Private)",id="abcdef1234";
  Object opt(String k){return "public".equals(k)?visible:null;}
  String optString(String k,String fallback){return "description".equals(k)?desc:"id".equals(k)?id:fallback;}
 }
 static void check(boolean x){if(!x)throw new AssertionError();}
 public static void main(String[] args){
  Fixture f=new Fixture();
  check(!isSyncGist(null)&&!isSyncGist(f));
  f.visible=Boolean.TRUE;check(!isSyncGist(f));
  f.visible=Boolean.FALSE;check(isSyncGist(f));
  f.desc="other";check(!isSyncGist(f));
  f=new Fixture();f.visible=Boolean.FALSE;f.id="";check(!isSyncGist(f));
  System.out.println("PASS Gist selector: only marked non-public records, no credentials or network");
 }
''' +guard+'\n}'
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'GistTest.java'
 p.write_text(harness,encoding='utf8')
 subprocess.run(['java',str(p)],check=True)

# Check the JS bridge separately so changes in the UI cannot mask native failures.
assert html.count("'X-Star-Slot'")==6 and '/account/starred?page=' in html
