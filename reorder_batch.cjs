const fs = require("fs");
const path = require("path");

const targetFiles = ["flatten/MockToken.sol"];

function reorderFile(relativePath) {
  const filePath = path.join(process.cwd(), relativePath);
  console.log(`Processing ${filePath}...`);

  let content;
  try {
    // Try reading as UTF-16LE first (common for some PowerShell redirects)
    content = fs.readFileSync(filePath, "utf16le");
    if (content.charCodeAt(0) === 0xfeff) {
      content = content.slice(1);
    }
    // Check if it looks like valid text. If not, try utf8
    if (!content.includes("// File") && !content.includes("pragma solidity")) {
      throw new Error("Not UTF-16LE");
    }
    console.log("Read as UTF-16LE");
  } catch (e) {
    content = fs.readFileSync(filePath, "utf8");
    console.log("Read as UTF-8");
  }

  // Split by "// File "
  const parts = content.split(/\/\/ File\s+/);

  if (parts.length <= 1) {
    console.error(`Could not split file ${relativePath}!`);
    return;
  }

  const header = parts[0];
  const blocks = parts.slice(1).map((part) => {
    const firstLine = part.split(/[\r\n]+/)[0].trim();
    return {
      path: firstLine,
      content: "// File " + part,
    };
  });

  // Helper to find block by partial path
  function findBlock(keyword) {
    return blocks.find((b) => b.path.includes(keyword));
  }

  const contextBlock = findBlock("Context.sol");
  const ierc20Block = blocks.find((b) => b.path.endsWith("IERC20.sol"));
  const errorsBlock = findBlock("draft-IERC6093.sol");
  const metadataBlock = findBlock("IERC20Metadata.sol");
  const ownableBlock = findBlock("Ownable.sol");
  const erc20Block = findBlock("ERC20.sol");

  // Find the main contract block. It's the one that matches the filename or is not one of the above.
  // In this case, we know the filename.
  const filename = path.basename(relativePath);
  const mainContractBlock = findBlock(filename);

  const orderedBlocks = [
    contextBlock,
    ierc20Block,
    errorsBlock,
    metadataBlock,
    ownableBlock,
    erc20Block,
    mainContractBlock,
  ];

  const missing = orderedBlocks
    .map((b, i) => (b ? null : i))
    .filter((i) => i !== null);
  if (missing.length > 0) {
    console.error(`Could not find all blocks for ${relativePath}!`);
    console.log("Missing indices:", missing);
    // Fallback: Add any remaining blocks that weren't explicitly ordered
    const usedBlocks = new Set(orderedBlocks.filter((b) => b));
    const remainingBlocks = blocks.filter((b) => !usedBlocks.has(b));
    if (remainingBlocks.length > 0) {
      console.log("Appending remaining blocks...");
      orderedBlocks.push(...remainingBlocks);
    }
  }

  const newContent =
    header +
    orderedBlocks
      .filter((b) => b)
      .map((b) => b.content)
      .join("\n");
  fs.writeFileSync(filePath, newContent, "utf8");
  console.log(`Successfully reordered ${relativePath}`);
}

for (const file of targetFiles) {
  reorderFile(file);
}
