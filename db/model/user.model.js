import db from "../db.js"

const userCollection = db.collection('user');

export async function createNewUser(username, password){
    const dbResponse = await userCollection.insertOne({
        username: username,
        password: password,
        createdOn: Date.now(),
    })
    return dbResponse.insertedId;
}

