import { Hono } from "hono";
import { createNewUser, findUserById, findUserByUsername, comparePasswords, createNewGithubUser } from "../db/model/user.model.js"
import { createNewSession, getSession, deleteSession } from "../db/model/sessions.model.js"
import { getCookie } from "hono/cookie"
import { sign, verify } from "hono/jwt";

const app = new Hono();

app.get("/me", async function(c){
    const sessionId = getCookie(c, "sessionId");
    if (!sessionId){
        return c.json("No cookie found", 401)
    }
    const session = await getSession(sessionId);
    if(!session){
        return c.json("No active session", 401);
    }
    return c.json({username: session.username});

})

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
    if (!username || !password){
        return c.json("Missing username or password", 400);
    }
    //console.log(username, password, userDbData.password);
    //validate

    if(await comparePasswords(username, password)){
        const sessionId =  await createNewSession(username)
        return c.json({
            sessionId: sessionId
        }, 200)
    }

    return c.text("invalid username or password", 401)
})

app.post("/github-login", async function (c) {
    const body = await c.req.json();
    const accessToken = body.accessToken;
    if (!accessToken){
        return c.json("No access token.", 400)
    }

    const res = await fetch("https://api.github.com/user/emails", {
        method: "GET",
        headers: {"authorization": "Bearer " + accessToken, "accept": "application/json"}
    });

    if (!res.ok){
        return c.json("Something went wrong", 401)
    }

    const list = await res.json();

    const object = list.find(e => e.primary && e.verified);
    if (!object){
        return c.json( "No email found", 400)
    }
    const email = object.email;

    const user = await findUserByUsername(email);
    if (!user){
        const user = await createNewGithubUser(email);
    }

    const sessionId =  await createNewSession(email)
        return c.json({
            sessionId: sessionId
        }, 200)


})

app.post("/logout", async function(c){
    const sessionId = getCookie(c, "sessionId");
    if (!sessionId){
        return c.json("No cookie found", 401)
    }
    const session = await getSession(sessionId);
    if(!session){
        return c.json("No active session", 401);
    }
    await deleteSession(sessionId);
    return c.json(`/${session.username} has logged out`, 200 );

})

app.post("/ticket", async function(c){
    const sessionId = getCookie(c, "sessionId");
    if (!sessionId){
        return c.json("No cookie found", 401)
    }
    const session = await getSession(sessionId);
    if(!session){
        return c.json("No active session", 401);
    }

    const ticket = await sign(
        { username: session.username, exp: Math.floor(Date.now() / 1000) + 30 },
        process.env.TICKET_SECRET
    );

    return c.json({ticket: ticket});
    

})



export default app;