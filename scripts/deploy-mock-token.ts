import { network } from "hardhat";
const { ethers } = await network.connect();
const providerNetworkName = (await ethers.provider.getNetwork()).name ?? "unknown";
const networkName = providerNetworkName ?? "hardhat";

interface DeploymentInfo {
    network: string;
    contractAddress: string;
    deployerAddress: string;
    transactionHash: string;
    blockNumber: number | null;
    timestamp: string;
    tokenName: string;
    tokenSymbol: string;
    initialSupply: string;
    gasUsed: string;
}

async function main(): Promise<void> {
    console.log(`🚀 Deploying MockToken contract to ${networkName}...`);

    // Get the deployer account
    const [deployer] = await ethers.getSigners();
    console.log("📝 Deploying with account:", deployer.address);

    // Check balance
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("💰 Account balance:", ethers.formatEther(balance), "ETH/BNB");

    if (balance < ethers.parseEther("0.01")) {
        console.warn("⚠️  Warning: Low balance. Make sure you have enough funds for deployment.");
    }

    // Token configuration
    const TOKEN_NAME = "Mock Token";
    const TOKEN_SYMBOL = "MTK";
    const INITIAL_SUPPLY = 1000000; // 1 million tokens

    // Deploy MockToken contract
    console.log("\n📦 Deploying MockToken contract...");
    console.log(`   Name: ${TOKEN_NAME}`);
    console.log(`   Symbol: ${TOKEN_SYMBOL}`);
    console.log(`   Initial Supply: ${INITIAL_SUPPLY}`);

    const MockToken = await ethers.getContractFactory("MockToken");
    const mockToken = await MockToken.deploy(TOKEN_NAME, TOKEN_SYMBOL, INITIAL_SUPPLY);

    await mockToken.waitForDeployment();
    const contractAddress = await mockToken.getAddress();

    console.log("✅ MockToken deployed to:", contractAddress);
    console.log("🔗 Transaction hash:", mockToken.deploymentTransaction()?.hash);

    // Save deployment info
    const deploymentInfo: DeploymentInfo = {
        network: networkName,
        contractAddress: contractAddress,
        deployerAddress: deployer.address,
        transactionHash: mockToken.deploymentTransaction()?.hash || "",
        blockNumber: mockToken.deploymentTransaction()?.blockNumber || null,
        timestamp: new Date().toISOString(),
        tokenName: TOKEN_NAME,
        tokenSymbol: TOKEN_SYMBOL,
        initialSupply: INITIAL_SUPPLY.toString(),
        gasUsed: mockToken.deploymentTransaction()?.gasLimit?.toString() || "N/A"
    };

    console.log("\n💾 Deployment Info:");
    console.log(JSON.stringify(deploymentInfo, null, 2));

    // Instructions for verification
    console.log(`\n🔍 To verify the contract on Block Explorer, run:`);
    console.log(`npx hardhat verify --network ${networkName} ${contractAddress} "${TOKEN_NAME}" "${TOKEN_SYMBOL}" ${INITIAL_SUPPLY}`);

    console.log("\n🎉 Deployment completed successfully!");
}

// Run deployment immediately when this script is executed
main()
    .then(() => process.exit(0))
    .catch((error: Error) => {
        console.error(error);
        process.exit(1);
    });

export default main;
