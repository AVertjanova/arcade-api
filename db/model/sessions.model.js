import db from "../db.js"
import { ObjectId } from "mongodb";

const sessions = db.collection("sessions");

export async function createNewSession(username){
    const sessionId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await sessions.insertOne({_id: sessionId, username: username, expiresAt});
    return sessionId;
}
    
export async function getSession(sessionId){
    return await sessions.findOne({_id: sessionId});
}

export async function deleteSession(sessionId){
    return await sessions.deleteOne({_id: sessionId});
}

    
    
    
    // const dbResponse = await sessions.insertOne({
    //     username: username,
    //     password: password,
    //     createdOn: Date.now()
    // })
    // return dbResponse.insertedId;
