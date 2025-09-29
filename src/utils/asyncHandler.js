const asyncHandler = (fn) =>{
    return (req,res,next) =>{
        Promise.resolve(fn(req,res,next)).catch((error) => next(error))
    }

}

export {asyncHandler}

// const asyncHandler = (func) = async(req,res,next)=>{
//     try {
//         await func(req, res, next)
//     } catch (error) {
//         // console.log('error arrived..', error)
//         res.status(error.code || 500).json({
//             success: false,
//             message: error.message
//         })
//     }
// }
