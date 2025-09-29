import {asyncHandler} from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import {User} from "../models/user.model.js";
import { uploadOnClodinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";


const generateTokens = async (userId)=>{
    try {
        const user  = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()
        user.refreshToken = refreshToken
        await user.save({validateBeforeSave : false})
        return {accessToken, refreshToken}

    } catch (error) {
        throw new ApiError(500, "error in generating tokens")
    }
}

const registerUser = asyncHandler (  async (req, res) => {
    // await res.status(200).json({
    //     message : "ok"
    // })
    // logic building for register work
    // get user details from frontend
    // validations like- empty field, correct email format
    // check if user already exist : username , email
    // check for files : avatar is required
    // upload them to cloudinary : check for avatar
    // create user object - create entry in db
    // remove password and refresh token field from response
    // check for user creation 
    // return response else send error
    const {fullName, email, username, password }= req.body
    // if(fullName ===""){
    //     throw new ApiError(400, "fullName is required")
    // }
    if(
        [fullName, email, username, password].some((field)=> field?.trim() === "")
    ){
        throw new ApiError(400, "All fields is required")
    }
    const existeduser = await User.findOne({
        $or: [{username},{email}]
    })
    if(existeduser){
        throw new ApiError(409, "User with email & username already existed")
    }

    // console.log(req.files)

    let avatarlocalpath = req.files?.avatar[0]?.path;
    const coverImagelocalpath = req.files?.coverImage[0]?.path;
    if(!avatarlocalpath){
        console.log("avatar local is not coming")
        throw new ApiError(400, "Avatar file is required")
    }
    
    avatarlocalpath = `.\\${avatarlocalpath}`;
    const avatarupload= await uploadOnClodinary(avatarlocalpath);
    const coverImageupload = await uploadOnClodinary(coverImagelocalpath);

    if(!avatarupload){
        throw new ApiError(400, "Avatar file is required, not uploaded on cloudinary")
    }

    const user= await User.create({
        fullName,
        avatar : avatarupload.url,
        coverImage : coverImageupload?.url || "",
        email,
        password,
        username : username.toLowerCase()
    })

    const createduser= await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if(!createduser){
        throw new ApiError(500, "Internal Server error")
    }

    return res.status(201).json(
        new ApiResponse(200, "user registered successfully",createduser)
    )
})

const loginUser = asyncHandler( async(req,res)=>{
    // take username and password from req body
    // username or email 
    // find the user 
    // check password 
    // access and refresh tokens
    // send cookie

    const {email, username , password}= req.body
    if(!username || !email){
        throw new ApiError(400 , "can't get the username or email.")
    }
    let user = await User.findOne({
        $or: [{username}, {email}]
    })
    if(!user){
        throw new ApiError(404, "username or email does not exist")
    }
    const isPasswordValid = await user.isPasswordCorrect(password)
    if(!isPasswordValid){
        throw new ApiError(401, "Invalid user credential")
    }
    const {accessToken , refreshToken} = await generateTokens(user._id)
    user= await User.findById(user._id).select(
        "-password -refreshToken"
    )

    const options= {
        httpOnly:true,   // only modify by server
        secure:true
    }
    return res.status(200)
    .cookie("accessToken",accessToken,options)
    .cookie("refreshToken",refreshToken,options)
    .json(
        new ApiResponse(200,"user logged in",{
            user: user,accessToken,refreshToken
        })
    )

})

const logoutUser= asyncHandler ( async(req,res)=>{
    const user = await User.findByIdAndUpdate( req.user._id,{
        $set: {
            refreshToken:undefined
        }
    },
    {
        new:true
    })

    const options= {
        httpOnly:true,   // only modify by server
        secure:true
    }
    return res
    .status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken", options)
    .json(
        new ApiResponse(200, "user logged out",{})
    )
})

const refreshAccessToken = asyncHandler(async(req,res)=>{
    try {
        const incomingRefreshToken = req.cookie.refreshToken || req.body.refreshToken
        if(!incomingRefreshToken){
            throw new ApiError(401,"Refresh token coming error")
        }
        const decodedToken= jwt.verify(
            incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET
        )
        const user = await User.findById(decodedToken?._id)
        if(!user){
            throw new ApiError(401, "refresh token not find")
        }
    
        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401, "refresh token is expired or used")
        }
    
        const options= {
            httpOnly:true,
            secure:true
        }
        const {accessToken, newRefreshToken} = await generateTokens(user._id)
        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(200, "Tokens refreshed..",{
                accessToken, newRefreshToken
            })
        )
    } catch (error) {
        throw new ApiError(401,"error in refreshing tokens")
    }

})

const changeCurrentPassword = asyncHandler(async(req,res)=>{
    const {oldPassword , newPassword} = req.body
    const user = await User.findById(req.user?._id);
    const isPasswordCorrect = await  user.isPasswordCorrect(oldPassword)
    if(!isPasswordCorrect){
        throw new ApiError(404, "Invalid Old Password")
    }
    user.password= newPassword
    await user.save({validateBeforeSave: false})
    return res
    .status(200)
    .json( new ApiResponse(200,"Password changed..", {}))
})

const getCurrentUser= asyncHandler(async(req,res)=>{
    return res
    .status(200)
    .json(200,"current user fetched ",req.user)
})

const updateAccountDetails = asyncHandler(async(req,res)=>{
    const {fullName, email, username}= req.body
    if(!username || !email){
        throw new ApiError(400,"All details required")
    }

    const user = await User.findByIdAndUpdate(req.user?._id,
        {
            $set:{
                fullName,
                email : email
            }
        },{
            new:true
        }
    ).select("-password")
    return res
    .status(200)
    .json(new ApiResponse(200,"Account details updated successfully",user))
})

const updateAvatar  = asyncHandler(async(req,res)=>{
    const avatarlocalpath = req.file?.path
    if(! avatarlocalpath){
        throw new ApiError(400,"Avatar file is missing")
    }

    const avatar = await uploadOnClodinary(avatarlocalpath)
    if(! avatar.url){
        throw new ApiError(400,"Error while uploading on cloudinary")
    }

    const user = await User.findByIdAndUpdate(req.user?._id,
        {
            $set:{
                avatar: avatar.url
            }
        },
        {
            new:true
        }
    ).select("-password")

    return res
    .status(200)
    .json(new ApiResponse(200,"avatar updated successfully", user))
})

const getUserChannelProfile= asyncHandler(async(req,res)=>{
    const {username} = req.params
    if(!username?.trim()){
        new ApiError(404, "username is not given")
    }

    const channel = await User.aggregate([
        {
            $match:{
                username:username?.toLowerCase()
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"channel",
                as:"subscribers"
            }
            
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"subsciber",
                as:"subscribedTo"
            }
        },
        {
            $addFields:{
                subscribersCount:{
                    $size: "$subscribers"
                },
                channelsSubscribedToCount:{
                    $size:"$subscribedTo"
                },
                isSubscribed:{
                    $cond:{
                        if:{
                            $in:[req.user?._id, "$subscribers.subscriber"]
                        },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project:{
                fullName:1,
                username:1,
                email:1,
                subscribersCount:1,
                channelsSubscribedToCount:1,
                avatar:1,
                coverImage:1,
                isSubscribed:1
            }
        }
    ])

    if(!channel?.length){
        throw new ApiError(400, "username is not found")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(200, "User channel fetched successfully", channel[0])
    )
})

const getWatchHistory = asyncHandler(async(req,res)=>{
    const user = await User.aggregate([
        {
            $match:{
                _id: new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup:{
                from:"videos",
                localField:"watchHistory",
                foreignField:"_id",
                as:"watchHistory",
                pipeline:[
                    {
                        $lookup:{
                            from:"users",
                            localField:"owner",
                            foreignField:"_id",
                            as:"owner",
                            pipeline:[
                                {
                                    $project:{
                                        fullName: 1,
                                        username :1,
                                        avatar:1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields:{
                            owner:{
                                $first:"$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, 
            "Watch History fetched successfully",
            user[0].watchHistory
        )
    )
})

export {
    registerUser, 
    loginUser, 
    logoutUser , 
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateAvatar,
    getUserChannelProfile,
    getWatchHistory
} 