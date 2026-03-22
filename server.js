require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { spawn } = require("child_process");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({ windowMs: 60 * 1000, max: 10 });
app.use("/api/", limiter);

const COOKIES_PATH = path.join(__dirname, "cookies.txt");

app.post("/api/instagram", (req, res) => {
  const { url } = req.body;

  if (!url || !url.includes("instagram.com")) {
    return res.status(400).json({ message: "Invalid Instagram URL" });
  }

  // Set headers to force download
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="instagram-video.mp4"',
  );

  // Spawn yt-dlp to stream stdout directly
  const ytdlp = spawn("yt-dlp", [
    "--cookies",
    COOKIES_PATH,
    "-f",
    "mp4/best",
    "--no-playlist",
    "--user-agent",
    "Mozilla/5.0",
    "-o",
    "-", // output to stdout
    url,
  ]);

  // Pipe video data directly to response
  ytdlp.stdout.pipe(res);

  ytdlp.stderr.on("data", (data) => {
    console.error("yt-dlp error:", data.toString());
  });

  ytdlp.on("close", (code) => {
    if (code !== 0) {
      console.error("yt-dlp exited with code", code);
    }
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Backend running on http://localhost:${PORT}`),
);
