import { Router } from "express";


export const trainRouter = Router();


trainRouter.get('/', (req, res) =>{


res.send({data: [1, 2, 3]})


})