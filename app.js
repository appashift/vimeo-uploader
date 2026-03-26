/* =============================
   CONFIGURATION
============================= */
const accessToken = "df1637dd70209481bac9e05fd2d224a7";
const correctPassword = "bsl2026!";
const vimeoFolderURI = "/users/114985132/folders/28711227";

/* =============================
   ELEMENTS
============================= */
const authBox = document.getElementById("authBox");
const studentInfo = document.getElementById("studentInfo");
const pwBtn = document.getElementById("pwBtn");
const studentBtn = document.getElementById("studentBtn");
const dropzone = document.getElementById("dropzone");
const progressContainer = document.getElementById("progressContainer");
const progressBar = document.getElementById("progressBar");
const successMessage = document.getElementById("successMessage");

let finalFileName = "";

/* =============================
   PASSWORD LOGIC
============================= */
pwBtn.onclick = () => {
    const pw = document.getElementById("pw").value.trim();
    if (pw === correctPassword) {
        authBox.style.display = "none";
        studentInfo.style.display = "block";
    } else {
        alert("Incorrect password.");
    }
};

/* =============================
   STUDENT NAME + NUMBER
============================= */
studentBtn.onclick = () => {
    const name = document.getElementById("studentName").value.trim();
    const number = document.getElementById("studentNumber").value.trim();

    if (!name || !number) {
        alert("Please enter both your name and number.");
        return;
    }

    const safeName = name.replace(/[^a-z0-9]/gi, "_");
    const safeNumber = number.replace(/[^a-z0-9]/gi, "_");

    finalFileName = `${safeName}-${safeNumber}.mp4`;

    studentInfo.style.display = "none";
    dropzone.style.display = "flex";
};

/* =============================
   DROPZONE
============================= */
dropzone.onclick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "video/*";
    input.onchange = () => uploadFile(input.files[0]);
    input.click();
};

dropzone.ondragover = e => {
    e.preventDefault();
    dropzone.classList.add("hover");
};

dropzone.ondragleave = () => dropzone.classList.remove("hover");

dropzone.ondrop = e => {
    e.preventDefault();
    dropzone.classList.remove("hover");
    uploadFile(e.dataTransfer.files[0]);
};

/* =============================
   UPLOAD PROCESS
============================= */
function uploadFile(file) {

    dropzone.innerText = "Preparing upload...";
    progressContainer.style.display = "block";
    successMessage.style.display = "none";

    const metadata = {
        name: finalFileName,
        upload: { approach: "tus", size: file.size }
    };

    if (vimeoFolderURI) {
        metadata.folder_uri = vimeoFolderURI;
    }

    console.log("Requesting Vimeo ticket...");

    fetch("https://api.vimeo.com/me/videos", {
        method: "POST",
        headers: {
            "Authorization": "Bearer " + accessToken,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(metadata)
    })
    .then(res => res.json())
    .then(data => {

        console.log("Vimeo response:", data);

        if (!data.upload || !data.upload.upload_link) {
            alert("Vimeo rejected upload ticket. Check token + folder permissions.");
            return;
        }

        const uploadUrl = data.upload.upload_link;

        console.log("Upload URL:", uploadUrl);

        const uploader = new tus.Upload(file, {
            endpoint: uploadUrl,
            chunkSize: 10 * 1024 * 1024,
            retryDelays: [0, 800, 2000, 5000],

            onError: err => {
                console.error("TUS error:", err);
                dropzone.innerText = "Upload failed: " + err;
            },

            onProgress: (uploaded, total) => {
                const percent = (uploaded / total) * 100;
                progressBar.style.width = percent + "%";
                dropzone.innerText = `Uploading... ${percent.toFixed(1)}%`;
            },

            onSuccess: () => {
                dropzone.innerText = "Upload complete!";
                successMessage.style.display = "block";
            }
        });

        uploader.start();
    });
}