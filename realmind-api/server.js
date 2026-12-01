require("dotenv").config()
require("./config/db")

const express = require("express")
const cors = require("cors")

const app = express()

const allowedOrigins = [
    "https://fvdsrbhdh.vercel.app",
    "https://localhost",
    "http://localhost",
    "capacitor://localhost"
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error("No permitido por CORS"));
        }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

const authRoutes =
    require("./routes/authRoutes")

const questionRoutes =
    require("./routes/questionRoutes")

const gameRoutes =
    require("./routes/gameRoutes")

const rankingRoutes =
    require("./routes/rankingRoutes")

const profileRoutes =
    require("./routes/profileRoutes")

const planRoutes =
    require("./routes/planRoutes")

const storeRoutes =
    require("./routes/storeRoutes")

const achievementRoutes =
    require(
        "./routes/achievementRoutes"
    )

const publicationRoutes =
    require(
        "./routes/publicationRoutes"
    )

const historyRoutes =
    require(
        "./routes/historyRoutes"
    )
const userRoutes =
    require("./routes/userRoutes"
    )

const avatarRoutes = 
    require("./routes/avatarRoutes"
    )

const path =
    require("path")

const adminRoutes = require("./routes/adminRoutes");


app.use("/api/auth", authRoutes)

app.use("/api/questions", questionRoutes)

app.use("/api/games", gameRoutes)

app.use("/api/ranking", rankingRoutes)

app.use("/api/profile", profileRoutes)

app.use("/api/plans", planRoutes)

app.use("/api/publications", publicationRoutes)

app.use("/api/achievements", achievementRoutes)

app.use("/api/store", storeRoutes)

app.use("/api/history",historyRoutes)

app.use("/api",userRoutes)

app.use("/api/avatars", avatarRoutes)

app.use("/api/admin", adminRoutes);

app.use(
    "/images",
    express.static(
        path.join(
            __dirname,
            "../public/images"
        )
    )
)

app.get("/", (req, res) => {
    res.send("API REALMIND funcionando")
})

const PORT = process.env.PORT || 3000

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor corriendo en puerto ${PORT}`)
})

