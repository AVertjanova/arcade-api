import { ObjectId } from "mongodb";
import db from "../db.js"
import { createNewSession } from "./sessions.model.js";

const userCollection = db.collection('user');

// app.post("/login", async function(c){
//     const body = await c.req.json();
//     const username = body.username;
//     const password = body.password;

//     //validate data

//     const userDbData = await findUserByUsername(username);

//     //validate

//     if(userDbData.password === password){
//         const sessionId =  await createNewSession(username)
//         c.json({
//             sessionId: sessionId
//         }, 200)
//     }

//     return c.text("invalid username or password", 401)
// })



export async function createNewUser(username, password){
    const dbResponse = await userCollection.insertOne({
        username: username,
        password: password,
        createdOn: Date.now(),
    })
    return dbResponse.insertedId;
}

export async function findUserById(id){
    return await userCollection.findOne({
        _id: new ObjectId(id),
    },
    {projection: {
        password: 0
    }}
    )
}

export async function findUserByUsername(username){
    return await userCollection.findOne({
        username: username
    })
}