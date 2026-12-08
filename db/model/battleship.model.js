
import db from "../db.js"
import { ObjectId } from "mongodb";
import { createRandomBoard, checkPath, isValidHit, isGameComplete } from "@avertjanova/arcade-core"



const collection = db.collection("battleship");

export async function createNewBattleshipGame(username){
    const result = await collection.insertOne({
        status: "waitingForPlayer",
        board1: createRandomBoard(),
        board2: createRandomBoard(),
        turn: "player1",
        player1: username,
        player2: null,
        winner: null, 
        createdAt: new Date(),
    });
    return result.insertedId;
}

export async function retrieveBattleshipGameById(id) {
  return await collection.findOne(
    {
      _id: new ObjectId(id)
    }
  )
}

export async function addBattleshipPlayer(username, id) {
    const startGame = await collection.findOneAndUpdate(
        {
            _id: new ObjectId(id),
            status: "waitingForPlayer"
        },
        {
            $set: { status: 'playing', 
                    player2: username
            }
        },
        {
            returnDocument: "after"
        }

    )

    return startGame;

}

export async function updateGameState(id, boardNumber, board, turn, status, winner){
    const updatedGame = await collection.findOneAndUpdate(
        {
            _id: new ObjectId(id),
        },
        {
            $set: { [boardNumber]: board,
                    turn: turn,
                    status: status,
                    winner: winner
            }
        },
        {
            returnDocument: "after"
        }

    )

    return updatedGame;

}

export async function retrieveAllBattleshipGames() {
    return await collection.find().toArray()
}

export async function getGamesByStatus(status){
    return await collection.find({
        status: status
    }).toArray();
}

