import { raw } from "hono/html";
import { verify } from "hono/jwt";
import { createGame, revealCard, resolveChoices, isExpeditionOver} from "@avertjanova/arcade-core"
//import { diamant functions from model}

const rooms = {}

// // rooms[test1] = {
// conns: [],
// state: null, 
// started: false,
// choices { "a" : "stay", "b": "leave"}
// }

function send(conn, msg){
    if (conn.ws.readyState === 1){
        conn.ws.send(JSON.stringify(msg))

    }
}

export async function broadcast(room){
    const onlineConnections = [];
    for (let i = 0; i < room.conns.length; i++){
        onlineConnections.push(room.conns[i].username)
    }
    for (let i = 0; i < room.conns.length; i++){
        send(room.conns[i], {
            type: 'game',
            game: room.state,
            onlineUsers: onlineConnections
        })
    }

}

export async function joinGame(conn, gameId){
    console.log(`joinging game: ${gameId} for user: ${conn.username}`)

    const game = null;

    if (!rooms[gameId]){
        rooms[gameId] = {
            game: game,
            conns: [],
            state: null,
            started: false,
            choices: {}
        }
    }

    const room = rooms[gameId];
    room.conns.push(conn);
    conn.gameId = gameId;
    broadcast(room);

}

function makeChoice(conn, message){
    //logic for making a turn. How do I get this to wait until all players have made a move, and then starting the logic for revealing the card?
    console.log(`recieved from user: ${conn.username}, choice: ${conn.choice}`)

    const room = rooms[conn.gameId];

    if (!room || room.started === false){
        return send(conn, {type: "error", code: "No room available"});
    }

    if (room.state.expeditionOver === true){
        return send(conn, {type: "error", code: "Expedition Over"});
    
    }

    const choice = message.choice;

    if (choice != "stay" && choice != "leave"){
        return send(conn, {type: "error", code: "Invalid choice"});
    }

    let curPlayer = room.state.players.find(p => p.id === conn.username);
    if (! curPlayer || curPlayer.inCave === false){
        return send(conn, {type: "error", code: "Player not in cave/game"});
    }

    room.choices[conn.username] = message.choice;

    const inCavePlayers = room.state.players.filter(p => p.inCave === true);
    if (inCavePlayers.length !== Object.keys(room.choices).length){
        return // not all players have chosen.
    }
    
    room.state = resolveChoices(room.state, room.choices);

    if (isExpeditionOver(room.state)){
        room.state.expeditionOver = true;
    } else {
    room.state = revealCard(room.state);
    };
    room.choices = {};

    //this is where you update the game state. ex room.game.turn = room.game.turn === "x"? "0" : "X"
    broadcast(room)
}

export async function handleMessage(conn, rawMsg){
    let message;
    try {
        message = JSON.parse(String(rawMsg))
    } catch(e){
        return send(conn, { type: "error", code: "Bad message"});
    }

    if (!message || !message.type){
        return send(conn, {type: "error", code: "Unknown type"});
    }
    

    const type = message.type;
    
    if (type === 'auth'){
       
        try {
            let ticketData = await verify(message.ticket, process.env.TICKET_SECRET, "HS256")
            conn.username = ticketData.username;
            return joinGame(conn, conn.gameId)
        } catch (e) {
            conn.ws.close(4001, "Invalid ticket")
            return;
        }
    }
    
    if(!conn.username){
            send(conn, {type: "error", code: "Not logged in"})
            return;
    }

    if (type === "move"){
        return makeChoice(conn, message);
    }

    if (type === "start"){
        return startGame(conn)
    }
}

export async function leave(conn){
    const room = rooms[conn.gameId];
    if(room){
        const index = room.conns.indexOf(conn);
        if (index !== 1){
            room.conns.splice(index, 1);
        }
        if(room.conns.length === 0){
            delete rooms[conn.gameId]
        } else {
            broadcast(room);
        }
    }
}

export async function startGame(conn){
    const room = rooms[conn.gameId];

    if (!room|| room.started === true){
        return send(conn, {type: "error", code: "Game already started or no room available"});
    }

    if (room.conns.length < 3){
        return send(conn, {type: "error", code: "Not enough players"});
    }

    if (room.conns.length > 8){
        return send(conn, {type: "error", code: "Too many players"});
    }

    room.started = true;
    const players = [];

    for (let user of room.conns){
        players.push(user.username)
    }

    room.state = createGame(players, Math.random);
    room.state = revealCard(room.state);

    broadcast(room);
}