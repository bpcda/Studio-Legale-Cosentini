// Run once with server credentials. Never expose APPWRITE_API_KEY to Vite.
import { Client, Databases, Storage, Permission, Role } from "node-appwrite";
const { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY } = process.env;
if (!APPWRITE_ENDPOINT || !APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) throw Error("Missing Appwrite server configuration");
const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID).setKey(APPWRITE_API_KEY);
const db = new Databases(client);
const storage = new Storage(client);
const admin = Role.label("admin");
const permissions = [Permission.read(Role.any()),Permission.create(admin),Permission.update(admin),Permission.delete(admin)];
async function create(action) {
  try { await action(); } catch (error) {
    if (error.code !== 409) throw error;
  }
}
await create(() => db.createCollection("main","archive","Attestati e pubblicazioni",permissions,false));
for (const [key,size,required] of [
  ["category",40,true],["title",300,true],["source",200,true],["detail",300,false],
  ["link",1500,false],["format",16,false],["fileId",36,false],
]) await create(() => db.createStringAttribute("main","archive",key,size,required));
await create(() => db.createIntegerAttribute("main","archive","year",true,1900,2100));
await create(() => storage.createBucket("archive","Archivio pubblico",permissions,false,true,10485760,["jpg","jpeg","png","webp","pdf"]));
console.log("Verificare gli attributi e i permessi di main/archive e del bucket archive prima del rilascio.");
