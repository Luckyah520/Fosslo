"""Validate the native quota counter with fake HTTP responses. Requires Python and JDK 17."""
from pathlib import Path
import subprocess, tempfile
src=Path('Main.java').read_text('utf8')
def part(start,stop):
    i=src.index(start)
    return src[i:src.index(stop,i)]
code=part('static long headerLong(', 'final java.util.Map')+part(' static final class Meter {',' final Meter coreMeter')
program=r'''
import java.net.*;
import java.util.*;
class CheckMeter {
 static class Row {
  Map<String,Object> fields=new HashMap<>();
  Row put(String name,Object val){fields.put(name,val);return this;}
  long optLong(String name){return ((Number)fields.get(name)).longValue();}
 }
 static HttpURLConnection result(long reset,int left)throws Exception{
  return new HttpURLConnection(new URL("https://example.invalid/")){
   public void connect(){throw new AssertionError();}
   public void disconnect(){}
   public boolean usingProxy(){return false;}
   public String getHeaderField(String key){
    if(key.endsWith("-Reset"))return Long.toString(reset);
    if(key.endsWith("-Limit"))return "60";
    if(key.endsWith("-Remaining"))return Integer.toString(left);
    return null;
   }
  };
 }
 static void verify(Meter m,long reset,int reported,int expected,int calls)throws Exception{
  Row row=new Row().put("limit",60).put("reset",reset).put("remaining",reported);
  m.fill(row);
  if(row.optLong("responses")!=calls||row.optLong("remaining")!=expected)throw new AssertionError();
 }
 public static void main(String[] args)throws Exception{
  Meter core=new Meter(),search=new Meter();
  long end=System.currentTimeMillis()/1000+1000;
  verify(core,end,44,44,0);
  core.add(result(end,43),true);
  verify(core,end,44,43,1);
  verify(core,end,42,42,1);
  core.add(result(end,44),true);
  verify(core,end,44,43,2);
  core.add(result(end,21),false);
  verify(core,end,44,43,3);
  verify(core,end+3600,60,60,3);
  verify(search,end,50,50,0);
  core.clear();
  verify(core,end,45,45,0);
  System.out.println("Quota counter passed 8 checks");
 }
''' + code.replace('org.json.JSONObject','Row') + '\n}\n'
with tempfile.TemporaryDirectory() as d:
    path=Path(d)/'CheckMeter.java'
    path.write_text(program,encoding='utf8')
    subprocess.run(['java',str(path)],check=True)
