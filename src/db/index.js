import mongoose from "mongoose";
import { DB_name } from "../constants.js";

const connectDB= async ()=>{
    try{
        const connInst = await mongoose.connect(`${process.env.MONGO_DB_URI}${DB_name}`);
        console.log(`DB is conneted with host : ${connInst.connection.host}`);
    }
    catch(error){
        console.error(" error :",error)
        process.exit(1)
    }
}
export default connectDB;