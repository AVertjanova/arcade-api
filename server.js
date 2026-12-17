import { Hono } from "hono";
import {getCookie} from "hono/cookie"
import { serve, upgradeWebSocket } from "@hono/node-server"
import db from "./db/db.js"
import battleship from "./routes/battleship.route.js"
import user from "./routes/user.route.js"
import { WebSocketServer } from "ws";
import { verify } from "hono/jwt";
import diamant  from './routes/diamant.route.js'
import { joinGame, handleMessage, leave } from "./sockets/game.socket.js";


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

app.route('/api/battleship', battleship);
app.route('/api/user', user)

//I used cookies instead of tokens, does this still work? How do I convert it to cookies?
// async function usernameFromToken(token) {
//     try {
//         const secret = process.env.JWT_SECRET;
//         const login = await verify(token, secret, 'HS256');
//         return login.username;
//     } catch (e) {
//         return null;
//     }
// }

// onOpen
// -identify user
// -when joining a game with oponent as null, join that game

// onMessage
// -user choice to stay or leave
// -handle invalid game requests
// -end the game

// onclose
// -save game state in db

// onError
// -console.log





function socketEventHandler(c) {
    const gameId = c.req.query('gameId');
    const conn = { ws: null, username: null, gameId: gameId};
        //const token = getCookie(c, 'token'); //make this cookie?
        
        return {
            onOpen: async function (e, ws) {
                conn.ws = ws;
                // let username = await usernameFromToken(token);
                // console.log(`username from cookie: ${username}`);
                // if (!username) {
                //     return ws.close(4001, "INvalid user credentials");
                // }
                //conn.username = username;
                //joinGame(conn, gameId);
            },
            onMessage: function (e) { handleMessage(conn, e.data); },
            onClose: function () { leave(conn); },
            onError: function() { console.log("socket error")
    
            }
        };
    }

// https://localhost:3000/ws?gameId=1234
app.get('/ws', upgradeWebSocket(socketEventHandler))




const webSocketServer = new WebSocketServer({noServer: true});


serve({
    fetch: app.fetch,
    port: Number(process.env.PORT) || 3000,
    websocket: {server: webSocketServer}
});