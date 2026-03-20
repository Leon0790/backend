// server.js
const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
const bodyParser = require("body-parser")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const axios = require("axios")

const app = express()
app.use(cors())
app.use(bodyParser.json())

// Replace with your MongoDB Atlas URI
mongoose.connect("mongodb+srv://<username>:<password>@cluster0.mongodb.net/leonTracker?retryWrites=true&w=majority")

const SECRET = "YOUR_SECRET_KEY"

// Schemas
const Teacher = mongoose.model("Teacher",{
    email:{type:String,unique:true},
    password:String,
    phone:String,
    paid:{type:Boolean,default:false}
})

const Student = mongoose.model("Student",{
    teacherId:String,
    name:String,
    grade:String,
    term:String,
    marks:Object,
    total:Number,
    mean:Number,
    comment:String
})

const Payment = mongoose.model("Payment",{
    teacherId:String,
    mpesaCode:String,
    amount:Number,
    verified:Boolean
})

// Registration
app.post("/register", async (req,res)=>{
    const {email,password,phone} = req.body
    try{
        const hashed = await bcrypt.hash(password,10)
        const teacher = await Teacher.create({email,password:hashed,phone})
        res.json({success:true, teacher})
    }catch(err){res.json({error:"Email already exists"})}
})

// Login
app.post("/login", async (req,res)=>{
    const {email,password} = req.body
    const teacher = await Teacher.findOne({email})
    if(!teacher) return res.json({error:"Invalid login"})
    const valid = await bcrypt.compare(password,teacher.password)
    if(!valid) return res.json({error:"Invalid login"})
    const token = jwt.sign({id:teacher._id,email:teacher.email},SECRET)
    res.json({success:true, token, paid:teacher.paid, teacherId:teacher._id})
})

// Add student
app.post("/student", async (req,res)=>{
    const {teacherId,name,grade,term,marks,comment} = req.body
    const total = Object.values(marks).reduce((a,b)=>a+b,0)
    const mean = total/Object.keys(marks).length
    const student = await Student.create({teacherId,name,grade,term,marks,total,mean,comment})
    res.json({success:true, student})
})

// Get students
app.get("/students/:teacherId", async (req,res)=>{
    const {teacherId} = req.params
    const students = await Student.find({teacherId})
    res.json(students)
})

// Edit student
app.put("/student/:id", async (req,res)=>{
    const {id} = req.params
    const {marks,name,comment,grade,term} = req.body
    const total = Object.values(marks).reduce((a,b)=>a+b,0)
    const mean = total/Object.keys(marks).length
    await Student.findByIdAndUpdate(id,{marks,name,comment,grade,term,total,mean})
    res.json({success:true})
})

// Delete student
app.delete("/student/:id", async (req,res)=>{
    await Student.findByIdAndDelete(req.params.id)
    res.json({success:true})
})

// M-Pesa Payment STK Push (demo)
app.post("/pay", async (req,res)=>{
    const {teacherId,phone} = req.body
    // TODO: integrate Daraja API here
    res.json({success:true,message:"STK Push initiated. Complete payment via M-Pesa."})
})

// Payment callback
app.post("/mpesa/callback", async (req,res)=>{
    const {teacherId,mpesaCode} = req.body
    await Teacher.findByIdAndUpdate(teacherId,{paid:true})
    await Payment.create({teacherId,mpesaCode,amount:500,verified:true})
    res.sendStatus(200)
})

app.listen(5000,()=>console.log("Backend running on port 5000"))
