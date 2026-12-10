
import { createRandomBoard, checkPath, isValidHit, isGameComplete, updateBoard } from "@avertjanova/arcade-core"
import { createNewBattleshipGame, retrieveBattleshipGameById, addBattleshipPlayer, updateGameState, retrieveAllBattleshipGames, getGamesByStatus } from "../db/model/battleship.model.js";
import { getSession } from "../db/model/sessions.model.js";
import { getCookie } from "hono/cookie";
import { Hono } from "hono"

const app = new Hono;

//start a new game
app.post('/', async function(c){
    //something with usernames
    //const user = c.req.param('username')
    //const body = await c.req.json();
    //const username  = body.username; 
    const username = await userFromCookie(c);
    console.log(username);
    if (!username){
        return c.json("No username", 401)
    }
    const newGameId = await createNewBattleshipGame(username)

    c.status(201);

    return c.json({
        newGameId: newGameId
    })
})

//get a specific game
app.get('/:id', async function(c){
    const id = c.req.param('id');
    //console.log(id);
    const game = await retrieveBattleshipGameById(id);

    if(game === null) {
        c.status(404)
        return c.json("Not entry value for id " + id)
    }

    const user = await userFromCookie(c);

    if(user === null || user != game.player1 && user != game.player2){
        if (game.status != "done"){
            return c.json("not a player", 401)
        }
        return c.json(game);
    }

    if(user === game.player1){
        const view = {
            ...game,
            board1: game.board1,
            board2: mask(game.board2)
        }
        return c.json(view, 200);
    }

    if(user === game.player2){
        const view = {
            ...game,
            board1: mask(game.board1),
            board2: game.board2
        }
        return c.json(view, 200);
    }

    return c.json("You shouldnt get here", 403);
})

//join as player 2
app.post('/:id/players', async function(c){
    //const user = c.req.param('username')
    //const body = await c.req.json();
    const username  = await userFromCookie(c); //body.username; 
    const id = c.req.param('id');

    if (!username){
        return c.json("No username", 401)
    }

    const curGame = await addBattleshipPlayer(username, id);

    if(curGame === null) {
        c.status(404)
        return c.json("Game not found or already has a player ")
    }

    return c.json(curGame);
})

//make a move
app.post('/:id/shots', async function(c) {
    const id = c.req.param('id');
    const body = await c.req.json();
    const username = await userFromCookie(c)//body.username; 
    const row = body.row;
    const col = body.col;

    if (!username){
        return c.json("No username", 401)
    }

    const curGame = await retrieveBattleshipGameById(id);

    console.log(curGame.turn, curGame[curGame.turn], username);
    if (curGame[curGame.turn] !== username){
        return c.json("Not your turn");
    }

    if (curGame.status != "playing"){
        return c.json("Not an active game");
    }

    if (row > 10 || col > 10){
        return c.json("Hit is out of bounds");
    }



    if (curGame.turn == "player1"){
        if (!isValidHit(curGame.board2, row, col)){
            return c.json("Not a valid hit");
        }
        curGame.board2 = updateBoard(curGame.board2, row, col)
        curGame.turn = curGame.turn === "player1" ? "player2" : "player1";
        if (isGameComplete(curGame.board2)){
            curGame.winner = "player1";
            curGame.status = "done";
            const updatedGame = await updateGameState(id, "board2", curGame.board2, curGame.turn, curGame.status, null);
            return c.json("Player 1 wins", updatedGame.board2);
        }
        const updatedGame = await updateGameState(id, "board2", curGame.board2, curGame.turn, curGame.status, null);
        return c.json(updatedGame.board2);
    

    } else {
        if (!isValidHit(curGame.board1, row, col)){
            return c.json("Not a valid hit");
        }
        curGame.board1 = updateBoard(curGame.board1, row, col)
        curGame.turn = curGame.turn === "player1" ? "player2" : "player1";
        if (isGameComplete(curGame.board1)){
            curGame.winner = "player2";
            curGame.status = "done";
            const updatedGame = await updateGameState(id, "board1", curGame.board1, curGame.turn, curGame.status, curGame.winner);
            return c.json("Player 2 wins", updatedGame.board1);
        }
        const updatedGame = await updateGameState(id, "board1", curGame.board1, curGame.turn, curGame.status, null);
        return c.json(updatedGame.board1);
    }

})

//get all games
app.get("/", async function (c){
    let dbResponse = await retrieveAllBattleshipGames();
    return c.json(dbResponse)
})

//get username from cookie
export async function userFromCookie (c){
    const sessionId = getCookie(c, "sessionId");
    if (!sessionId){
        return null;
    }
    const session = await getSession(sessionId);
    if(!session){
        return null;
    }
    return session.username;

}

export function mask(board){
    const maskedBoard = board.map(row => [...row]);
    for (let r = 0; r < maskedBoard.length; r++) {
        for (let c = 0; c < maskedBoard[r].length; c++) {
            if(maskedBoard[r][c] === 2 || maskedBoard[r][c] === 3 || maskedBoard[r][c] === 4 || maskedBoard[r][c]  === 5){
                maskedBoard[r][c]  = 0
            }
        }
    }
    return maskedBoard;
}

export default app;




