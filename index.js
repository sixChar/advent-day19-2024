const fs = require('fs');


// Read and parse input file 
let inp;
try {
    inp = fs.readFileSync('input2.txt', 'utf8');
} catch (err) {
    console.error("Error reading input: ", err);
    process.exit(1)
}

// Read useable words
const wordsEndIdx = inp.indexOf('\n');
const wordsStr = inp.substring(0, wordsEndIdx).trim();
const lines = inp.substring(wordsEndIdx).trim().split("\n");

const words = wordsStr.split(", ").sort();
// Could be more efficient with a tree structure (node: isInWords, w child (null or node), u, b, r, g) since this would allow culling earlier (if gwg has no children, gwgrbub can't be a word) not sure if it's worth it
// longest word in my inp is 8 so ~8 lookups seems fine, plus most get skipped
const wordMap = new Set(words);


// longest word
let longest = 0;
for (let i = 0; i < words.length; i++) {
    if (words[i].length > longest) {
        longest = words[i].length;
    } 
}


// Won't have to reallocate every string
let counts = new BigUint64Array(128);

let numCanMake = 0;
let numWays = 0n;
for (let i=0; i < lines.length; i++) {
    const line = lines[i];
    const lineLen = line.length;
    if (lineLen+1 > counts.length) {
        // only resize when needed but double the largest
        counts = new BigUint64Array(2*lineLen);
    }

    // 1 way to complete the string starting at the end (an empty string)
    counts[lineLen] = 1n;
    for (let j=lineLen-1; j >= 0; j--) {
        counts[j] = 0n;
        // Want the length to go off the end by one since we set that to 1
        const longestSubwordLen = Math.min(j + longest+1, lineLen+1) 
        for (let subWordLen=j+1; subWordLen < longestSubwordLen; subWordLen++) {
            // MEMORY ALLOC EWWW (only when counting the substring is possible though, I think)
            if (counts[subWordLen] > 0n && wordMap.has(line.substring(j,subWordLen))) {
                counts[j] += counts[subWordLen];
            }
        }
    }

    if (counts[0] > 0n) {
        numCanMake++;
        numWays += counts[0];
    }
}

console.log("Total valid: ", numCanMake);
console.log("Total ways: ", numWays);




