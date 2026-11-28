import { Hono } from "hono";
import { serve } from "@hono/node-server"
import db from "./db/db.js"

const app = new Hono();

const testcollection = db.collection('test');

export async function createTestData(){
    const dbResponse = await testcollection.insertOne({
        createdOn: Date.now()
    })
    return dbResponse.insertedId;
}

app.get("/", function (c){
    return c.text("Hello from api server")
});

app.post("/", async function(c){
    const logEntry = await createTestData();
    return c.text("recorded");
})

serve({
    fetch: app.fetch,
    port: Number(process.env.PORT) || 3000
});