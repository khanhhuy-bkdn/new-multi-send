import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const MultiSendModule = buildModule("MultiSendModule", (m) => {
  // Deploy MultiSend contract
  const multiSend = m.contract("MultiSend");

  return { multiSend };
});

export default MultiSendModule;