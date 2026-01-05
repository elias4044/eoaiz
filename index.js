// Reverted to old version

// Load environment variables
import 'dotenv/config';
import config from './lib/config.js';

// Libraries
import express from "express";
import cookieParser from "cookie-parser";
import router from "./server/main.js";


// Variables
const port = 3000;

// Config
const enableWebServer = true;

// -----------------
// Backend Setup
// -----------------
if (enableWebServer) {

    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/", router);

    app.listen(port, () => {
        console.log(`EOAIZ listening on port ${port}`);
    });

}