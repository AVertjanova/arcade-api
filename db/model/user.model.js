import { ObjectId } from "mongodb";
import db from "../db.js"
import { createNewSession } from "./sessions.model.js";
import bcrypt from "bcrypt"

const userCollection = db.collection('user');


export async function createNewUser(username, password){
    const hashedPass = await bcrypt.hash(password, 10);
    
    const dbResponse = await userCollection.insertOne({
        username: username,
        password: hashedPass,
        createdOn: Date.now(),
    })
    return dbResponse.insertedId;
}

export async function createNewGithubUser(email){
    const dbResponse = await userCollection.insertOne({
        username: email,
        createdOn: Date.now()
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
        username: username,
    })
}

export async function comparePasswords(username, password){
    if (!username || !password){
        return false;
    }
    const user = await findUserByUsername(username);
    if (!user){
        return false;
    }

    if (!user.password){
        return false;
    }

    return bcrypt.compare(password, user.password)

}