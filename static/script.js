
// =====================================
// MEDICINE LEAFLET SIMPLIFIER
// =====================================

// PDF.js configuration
pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// Get HTML elements
const pdfFile = document.getElementById("pdfFile");
const fileName = document.getElementById("fileName");
const medicineText = document.getElementById("medicineText");
const simplifyBtn = document.getElementById("simplifyBtn");
const status = document.getElementById("status");
const results = document.getElementById("results");

// Store extracted information
let originalText = "";
let simplifiedOutput = {};

// =====================================
// PDF UPLOAD
// =====================================

pdfFile.addEventListener("change", async function () {

    const file = pdfFile.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
        status.textContent = "Please select a valid PDF file.";
        pdfFile.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        status.textContent = "PDF must be smaller than 10 MB.";
        pdfFile.value = "";
        return;
    }

    fileName.textContent = "Selected: " + file.name;
    status.textContent = "Reading your PDF...";

    try {
        const buffer = await file.arrayBuffer();

        const pdf = await pdfjsLib.getDocument({
            data: new Uint8Array(buffer)
        }).promise;

        let extractedText = "";

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {

            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();

            const pageText = content.items
                .map(item => item.str)
                .join(" ");

            extractedText += pageText + "\n";
        }

        if (!extractedText.trim()) {
            throw new Error("No readable text found in this PDF.");
        }

        medicineText.value = extractedText;
        status.textContent = "PDF text extracted successfully!";

    } catch (error) {

        console.error(error);

        status.textContent =
            "Unable to read this PDF. Try another text-based PDF.";

    }

});

// =====================================
// SIMPLE LANGUAGE CONVERSION
// =====================================

function simplifyLanguage(text) {

    const replacements = [
        [/\badminister\b/gi, "give or take"],
        [/\badministered\b/gi, "given"],
        [/\bcontraindicated\b/gi, "should not be used in certain situations"],
        [/\badverse reactions?\b/gi, "unwanted effects"],
        [/\badverse effects?\b/gi, "unwanted effects"],
        [/\bhypertension\b/gi, "high blood pressure"],
        [/\bhypotension\b/gi, "low blood pressure"],
        [/\bpyrexia\b/gi, "fever"],
        [/\bcease\b/gi, "stop"],
        [/\bdiscontinue\b/gi, "stop taking"],
        [/\boral administration\b/gi, "taking by mouth"],
        [/\borally\b/gi, "by mouth"],
        [/\binflammation\b/gi, "swelling and irritation"],
        [/\bnausea\b/gi, "feeling sick"],
        [/\bsomnolence\b/gi, "sleepiness"],
        [/\bpruritus\b/gi, "itching"],
        [/\bedema\b/gi, "swelling"],
        [/\bmonitor\b/gi, "watch carefully"],
        [/\bconsult\b/gi, "speak with"],
        [/\bphysician\b/gi, "doctor"],
        [/\bapproximately\b/gi, "about"],
        [/\bprior to\b/gi, "before"],
        [/\bsubsequently\b/gi, "afterwards"],
        [/\badequate\b/gi, "enough"],
        [/\bprecautions\b/gi, "safety steps"]
    ];

    let result = text;

    replacements.forEach(([pattern, replacement]) => {
        result = result.replace(pattern, replacement);
    });

    return result;
}

// =====================================
// INFORMATION CLASSIFICATION
// =====================================

function findSection(text, keywords) {

    const lines = text.split(/\n|(?<=[.!?])\s+/);

    const matched = lines.filter(line => {

        const lower = line.toLowerCase();

        return keywords.some(keyword =>
            lower.includes(keyword)
        );

    });

    return matched.length
        ? simplifyLanguage(matched.join("\n"))
        : "No clearly labelled information found in the leaflet.";
}

// =====================================
// SIMPLIFY BUTTON
// =====================================

simplifyBtn.addEventListener("click", function () {

    originalText = medicineText.value.trim();

    if (!originalText) {
        status.textContent =
            "Please upload a PDF or paste medicine information first.";
        return;
    }

    if (originalText.length < 30) {
        status.textContent =
            "Please provide more medicine information.";
        return;
    }

    status.textContent = "Processing medicine information...";

    // Categorize information using keywords
    simplifiedOutput = {

        uses: findSection(originalText, [
            "indication", "indications", "used for",
            "uses", "treatment", "treats"
        ]),

        dosage: findSection(originalText, [
            "dosage", "dose", "how to take",
            "administration", "take this medicine"
        ]),

        sideEffects: findSection(originalText, [
            "side effect", "adverse reaction",
            "unwanted effect", "undesirable effect"
        ]),

        warnings: findSection(originalText, [
            "warning", "precaution", "caution",
            "allergy", "pregnancy", "breastfeeding"
        ]),

        storage: findSection(originalText, [
            "storage", "store", "temperature",
            "keep out of reach"
        ]),

        other: simplifyLanguage(originalText)

    };

    // Display results
    document.getElementById("usesResult").textContent =
        simplifiedOutput.uses;

    document.getElementById("dosageResult").textContent =
        simplifiedOutput.dosage;

    document.getElementById("sideEffectsResult").textContent =
        simplifiedOutput.sideEffects;

    document.getElementById("warningsResult").textContent =
        simplifiedOutput.warnings;

    document.getElementById("storageResult").textContent =
        simplifiedOutput.storage;

    document.getElementById("otherResult").textContent =
        simplifiedOutput.other;

    // Show results section
    results.hidden = false;

    status.textContent =
        "Information processed successfully!";

    results.scrollIntoView({
        behavior: "smooth"
    });

});

// =====================================
// TEXT TO SPEECH
// =====================================

document.getElementById("speakBtn").addEventListener("click", function () {

    if (!("speechSynthesis" in window)) {
        alert("Text-to-speech is not supported in this browser.");
        return;
    }

    speechSynthesis.cancel();

    const text = Object.values(simplifiedOutput).join(". ");

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-IN";
    speech.rate = 0.9;

    speechSynthesis.speak(speech);

});

// Stop reading
document.getElementById("stopBtn").addEventListener("click", function () {

    speechSynthesis.cancel();

});

// =====================================
// DOWNLOAD RESULTS
// =====================================

document.getElementById("downloadBtn").addEventListener("click", function () {

    let report = "MEDICINE LEAFLET SIMPLIFIER\n";
    report += "============================\n\n";

    const sections = {
        "MEDICINE USES": simplifiedOutput.uses,
        "DOSAGE INSTRUCTIONS": simplifiedOutput.dosage,
        "SIDE EFFECTS": simplifiedOutput.sideEffects,
        "WARNINGS AND PRECAUTIONS": simplifiedOutput.warnings,
        "STORAGE INSTRUCTIONS": simplifiedOutput.storage,
        "OTHER INFORMATION": simplifiedOutput.other
    };

    for (const [heading, content] of Object.entries(sections)) {
        report += heading + "\n";
        report += content + "\n\n";
    }

    report += "\nIMPORTANT:\n";
    report += "This is a basic educational text-processing tool, not an AI medical assessment.\n";
    report += "Always follow the original medicine leaflet and consult a doctor or pharmacist.\n";

    const blob = new Blob([report], {
        type: "text/plain"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "Medicine_Simplified_Report.txt";

    link.click();

    URL.revokeObjectURL(url);

});

// =====================================
// CLEAR AND RESET
// =====================================

document.getElementById("clearBtn").addEventListener("click", function () {

    medicineText.value = "";
    pdfFile.value = "";
    fileName.textContent = "No file selected";

    originalText = "";
    simplifiedOutput = {};

    results.hidden = true;

    status.textContent = "";

    speechSynthesis.cancel();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});
