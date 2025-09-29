import {v2 as cloudinary} from "cloudinary"
import fs from "fs"


// cloudinary.config({ 
//     cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
//     api_key: process.env.CLOUDINARY_CLOUD_NAME, 
//     api_secret: process.env.CLOUDINARY_API_SECRET
// });
cloudinary.config({ 
        cloud_name: 'dkc5srlwx', 
        api_key: '369325152415873', 
        api_secret: '7u2VuObgQJq-BhQWbqHRJ4xkOi4' // Click 'View API Keys' above to copy your API secret
    });

const uploadOnClodinary= async (localFilePath)=>{
    try {
        if(!localFilePath) return null
        const response= await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto"
        })
        console.log("file is uploaded on cloudinay ,", response.url)
        return response;
    } catch (error) {
        fs.unlinkSync(localFilePath) //remove the locally save temp file
        console.log("inside cloudinary.js , showing error")
        return null;
    }
}

export {uploadOnClodinary}
