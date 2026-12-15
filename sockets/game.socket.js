import { raw } from "hono/html";
//import { diamant functions from model}

const rooms = {}

function send(conn, msg){
    if (conn.ws.readyState === 1){
        conn.ws.send(JSON.stringify(msg))

    }
}

export async function broadcast(room){
    const onlineConnections = [];
    for (let i = 0; i < room.conns.length; i++){
        onlineConnections.push(conn.username)
    }
    for (let i = 0; i < room.conns.length; i++){
        send(conn, {
            type: 'game',
            game: room.game,
            onlineUsers: onlineConnections
        })
    }

}

export async function joinGame(conn, gameId){
    console.log(`joinging game: ${gameid} for user: ${conn.username}`)

    const game = await retrieveDiamantGameById(gameId);

    if (!rooms[gameId]){
        rooms[gameId] = {
            game: game,
            conns: [],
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

    if (!room)return;
    const choice = message.choice;

    if (choice != "stay" || choice != "leave"){
        return {error: "Invalid choice"}
    }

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
}

export async function leave(conn){
    const room = rooms[conn.gameId];
    if(room){
        const index = room.conns.indexOf(conn);
        if (index != 1){
            room.conns.splice(index, 1);
        }
        if(room.conns.length === 0){
            delete rooms[conn.gameId]
        } else {
            broadcast(room);
        }
    }
}