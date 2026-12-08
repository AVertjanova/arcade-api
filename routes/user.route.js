import { Hono } from "hono";
import { createNewUser, findUserById, findUserByUsername } from "../db/model/user.model.js"
import { createNewSession } from "../db/model/sessions.model.js"


const app = new Hono();

app.get('.username/:username', async function(c){
    const username = c.req.param("username");
    const dbResponse = await findUserByUsername(username);

    if(!dbResponse){
        c.status(404);
        return c.text("Not able to find username: " + username)
    }

    return c.json(dbResponse);
})

app.get("/:uniqueUserId", async function(c){
    const userId = c.req.param("uniqueUserId");
    const dbResponse = await findUserById(userId);

    if(!dbResponse){
        c.status(404);
        return c.text("Not able to find user with id: " + userId)
    }

    return c.json(dbResponse);
})

app.post("/", async function(c) {
    const body = await c.req.json();

    const username = body.username;
    const password = body.password;

    if(!username || !password){
        c.status(401);
        return c.text("Missing username or password")
    }

    const responseId = await createNewUser(username, password);
    return c.text("Created new user with id: " + responseId)
})

app.post("/login", async function(c){
    const body = await c.req.json();
    const username = body.username;
    const password = body.password;

    //validate data

    const userDbData = await findUserByUsername(username);

    console.log(username, password, userDbData.password);
    //validate

    if(userDbData.password === password){
        const sessionId =  await createNewSession(username)
        return c.json({
            sessionId: sessionId
        }, 200)
    }

    return c.text("invalid username or password", 401)
})

export default app;