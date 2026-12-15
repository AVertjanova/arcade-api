import { getSession } from "../db/model/sessions.model.js";
import { getCookie } from "hono/cookie";
import { Hono } from "hono"
import { createDeck, createGame, getWinner, isCaveCollapsed, isExpeditionOver, splitGems, resolveChoices, revealCard  } from "@avertjanova/arcade-core";

const app = new Hono;

export async function retrieveDiamantGameById(gameId){
    return //game by id
}




export default app;