import 'dotenv/config'
import connectDB from "./db/index.js";

import {app} from './app.js';



connectDB().
then(()=>{
    const port= process.env.PORT || 8000;
    app.on("error", (error)=>{
        console.log("error in connecting app : ", error)
        throw error
    })
    app.listen(process.env.PORT, ()=>{
        console.log(`Server is listening on port : ${process.env.PORT}`)
    })
})
.catch((err)=>{
    console.log("db connection failed .. ", err)
})

/*
import express from "express"
const app = express()
//ify function run immediately
(async ()=>{
    try{
        await mongoose.connect(`${process.env.MONGO_DB_URI}/${DB_name}`);
        app.on("error", (error)=>{
            console.error("Error in application" , error)
            throw error
        })
        app.listen(process.env.PORT, ()=>{
            console.log(" app is listening ..")
        })
    }
    catch(error){
        console.error("ERROR :", error);
        throw error
    }
})()
*/