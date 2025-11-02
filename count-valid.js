const fs = require('fs');
const readline = require('readline');


let inputFname = 'input.txt';

if (process.argv.length == 3) {
    if (process.argv[2] == 'help' || process.argv[2] == '-h') {
        console.log("USAGE: node count-valid.js [Optional filename | help]");
        process.exit();
    }
    inputFname = process.argv[2];
}



//--- CONSTANTS ---//

const NUM_CHARS = 5;
// Fast lookup table for tree indices
const CH_IDX = new Uint32Array(128) // NOTE: assuming ascii characters and extra bytes ok, avoids map
const CHARS = "wubrg"
for (let i=0; i < CHARS.length; i++) {
    CH_IDX[CHARS[i].charCodeAt()] = i;
}

//--- END CONSTANTS ---//



const input = fs.createReadStream(inputFname);

input.on('error', (err) => {
  console.error('Failed to open/read file:', err.message);
  process.exit(1);
});


const rl = readline.createInterface({
    input,
    crlfDelay: Infinity
});


// Tree holding valid words to use
let tree;
let longestWord = 0;

// Counts of ways of creating the line using the words, prealloc to what is probably big enough
let counts = new BigUint64Array(128);

let numCanMake = 0n;
let numWays = 0n;

let firstLine = true;
rl.on('line', (line)=> {
    if (firstLine) {

///--- BEGIN buildTree ---///
        // read in words and build tree (could just build a hashmap/set but then you need to take lots of substrings when processing and can't exit early. That was my first solution.)
        const words = line.trim().split(", ");

        // Each node in tree represents a word (valid or not) and holds an index to the node for every possible next word given the allowed characters. 
        // If a next word is never seen, the index is 0 to indicate no further words.
        // Also holds a bool as to whether that node's word exists in the list of valid words.
        tree = [{"exists": false, "children": new Uint32Array(NUM_CHARS)}];
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            if (word.length > longestWord) {
                longestWord = word.length;
            }


            let curr = 0;
            for (let ch = 0; ch < word.length; ch++) {
                // Lookup the child index based on the char basically converts 'w' to 0 for the first node, 'b' to 1 for the second, etc. 
                let childIdx = CH_IDX[word[ch].charCodeAt()];
                let child = tree[curr].children[childIdx];

                if (child == 0) {
                    child = tree.length;
                    tree.push({"exists": false, "children": new Uint32Array(NUM_CHARS)});
                    tree[curr].children[childIdx] = child;
                }
                curr = child;
            }
            // Set this word's node as existing
            tree[curr].exists = true;
        }

        // Could copy tree as a fixed Uint32Array (or overallocate and build it in place) for maybe better performance
        // (e.g. caching) but the tree should mostly fit in the cache with the input.

///--- END buildTree ---///

        firstLine = false;

    } else {
        line=line.trim();
        // Skip empty line.
        if (line == '') {
            return;
        }


///--- BEGIN countWays ---///
        const lineLen = line.length;
        if (lineLen+1 > counts.length) {
            // If line is longer than counts buffer, set count size to double largest line seen yet
            // counts is overwritten every iter so no need to worry about copying
            counts = new BigUint64Array(2 * (lineLen+1));
        }

        // the number of ways to make an empty string (1)
        counts[lineLen] = 1n;

        // Iterate from back
        for (let i=lineLen-1; i >= 0; i--) {
            // Only need to check as long as the longest word
            const checkEnd = Math.min(i + longestWord, lineLen); 

            let currNode = 0;

            // the ways of completing the string starting at i with the given words
            counts[i] = 0n;
            
            // j <= checkEnd b/c j has to go past the end of the line by 1 to count whole words
            for (let j=i+1; j <= checkEnd; j++) {
                // Step to next node based on char before j
                const childIdx = CH_IDX[line[j-1].charCodeAt()];
                currNode = tree[currNode].children[childIdx];

                if (currNode == 0) {
                    // tree stops, no words fit the rest of the string to check, exit early
                    // First version used a hashmap to check if substrings existed.
                    // I would have stuck with that for simplicity unless the code was
                    // really in need of the marginal improvement or the real data made it not marginal.
                    break
                }

                // Check if it's possible to complete the line with the string from i to j as a word
                if (counts[j] !== 0n && tree[currNode].exists) {
                    counts[i] += counts[j];
                }
            } 
        }

        if (counts[0] > 0n) {
            numCanMake++;
            numWays += counts[0];
        }
///--- BEGIN countWays ---///
    }
});


rl.on('close', ()=>{
    console.log("Possible: ", numCanMake);
    console.log("Number of ways: ", numWays);
});


