# 📖 Hướng Dẫn Chi Tiết: multiSendToken Function

## 🎯 Tổng Quan
Function `multiSendToken` cho phép gửi ERC20 token đến nhiều địa chỉ với số lượng khác nhau trong một giao dịch duy nhất.

## 📋 Function Signature
```solidity
function multiSendToken(
    address token,
    Recipient[] calldata recipients
) external nonReentrant
```

### Struct Recipient
```solidity
struct Recipient {
    address wallet;  // Địa chỉ ví nhận token
    uint256 amount;  // Số lượng token (đơn vị wei/smallest unit)
}
```

## 🔐 Approve Token - Bước Quan Trọng Nhất

### 1. Xác Định Địa Chỉ Cần Approve
- **Spender Address**: Địa chỉ contract MultiSend (VD: `0x123...abc`)
- **Token Address**: Địa chỉ ERC20 token muốn gửi (VD: `0x456...def`)

### 2. Tính Tổng Số Token Cần Approve
```
Tổng Amount = Σ(recipients[i].amount)
```

**Ví dụ:**
- Recipient 1: 100 tokens
- Recipient 2: 250 tokens  
- Recipient 3: 50 tokens
- **Tổng cần approve**: 400 tokens

### 3. Chuyển Đổi Đơn Vị
Token có `decimals` khác nhau, cần chuyển đổi chính xác:

```
Amount_Wei = Amount_Human × 10^decimals
```

**Ví dụ với USDT (decimals = 6):**
- Muốn gửi 100 USDT → `100 × 10^6 = 100,000,000`
- Muốn gửi 25.5 USDT → `25.5 × 10^6 = 25,500,000`

**Ví dụ với Token thông thường (decimals = 18):**
- Muốn gửi 100 tokens → `100 × 10^18 = 100000000000000000000`

### 4. Thực Hiện Approve
**Trên Metamask/Wallet:**
1. Kết nối với token contract
2. Gọi function `approve(spender, amount)`
   - `spender`: Địa chỉ MultiSend contract
   - `amount`: Tổng số token đã tính (đơn vị wei)

**Trên Block Explorer:**
1. Vào trang token contract
2. Tab "Write Contract"
3. Function `approve`
4. Nhập địa chỉ MultiSend và tổng amount

## 📊 Mapping Data Từ Backend

### 1. Format Dữ Liệu Đầu Vào (Backend)
```json
{
  "tokenAddress": "0x456...def",
  "recipients": [
    {
      "address": "0x111...aaa",
      "amount": "100.5",
      "decimals": 18
    },
    {
      "address": "0x222...bbb", 
      "amount": "250",
      "decimals": 18
    }
  ]
}
```

### 2. Xử Lý Mapping (Backend Logic)
```javascript
// Bước 1: Lấy thông tin token
const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
const decimals = await tokenContract.decimals();

// Bước 2: Chuyển đổi amount sang wei
const mappedRecipients = recipients.map(recipient => ({
  wallet: recipient.address,
  amount: ethers.parseUnits(recipient.amount.toString(), decimals)
}));

// Bước 3: Tính tổng cần approve
const totalAmount = mappedRecipients.reduce(
  (sum, recipient) => sum + recipient.amount, 
  BigInt(0)
);

// Bước 4: Chuẩn bị data cho contract call
const contractData = {
  token: tokenAddress,
  recipients: mappedRecipients,
  totalApproveNeeded: totalAmount
};
```

### 3. Validation Data
```javascript
function validateRecipients(recipients) {
  const errors = [];
  
  // Kiểm tra giới hạn
  if (recipients.length === 0) {
    errors.push("Danh sách recipients không được rỗng");
  }
  
  if (recipients.length > 500) {
    errors.push("Tối đa 500 recipients mỗi batch");
  }
  
  // Kiểm tra từng recipient
  recipients.forEach((recipient, index) => {
    // Kiểm tra địa chỉ
    if (!ethers.isAddress(recipient.wallet)) {
      errors.push(`Recipient ${index}: Địa chỉ không hợp lệ`);
    }
    
    if (recipient.wallet === ethers.ZeroAddress) {
      errors.push(`Recipient ${index}: Không được là địa chỉ zero`);
    }
    
    // Kiểm tra amount
    if (recipient.amount <= 0) {
      errors.push(`Recipient ${index}: Amount phải > 0`);
    }
  });
  
  return errors;
}
```

## 🔄 Quy Trình Thực Hiện Hoàn Chỉnh

### Bước 1: Chuẩn Bị Dữ Liệu
```javascript
// Input từ frontend/API
const inputData = {
  tokenAddress: "0x...",
  recipients: [
    { address: "0x111...", amount: "100" },
    { address: "0x222...", amount: "250.5" }
  ]
};

// Lấy decimals của token
const decimals = await getTokenDecimals(inputData.tokenAddress);

// Map sang format contract
const contractRecipients = inputData.recipients.map(r => ({
  wallet: r.address,
  amount: ethers.parseUnits(r.amount, decimals)
}));
```

### Bước 2: Tính Toán Approve
```javascript
// Tính tổng cần approve
const totalAmount = contractRecipients.reduce(
  (sum, r) => sum + r.amount, 
  BigInt(0)
);

// Kiểm tra allowance hiện tại
const currentAllowance = await tokenContract.allowance(
  userAddress, 
  multiSendAddress
);

// Nếu allowance không đủ, cần approve thêm
if (currentAllowance < totalAmount) {
  const approveAmount = totalAmount - currentAllowance;
  // Thông báo user cần approve
}
```

### Bước 3: Thực Hiện Giao Dịch
```javascript
// Gọi multiSendToken
const tx = await multiSendContract.multiSendToken(
  inputData.tokenAddress,
  contractRecipients
);

// Đợi confirm
const receipt = await tx.wait();

// Lấy events
const batchSentEvent = receipt.logs.find(
  log => log.fragment?.name === 'BatchSent'
);
```

## ⚠️ Lưu Ý Quan Trọng

### 1. Giới Hạn
- **Tối đa 500 recipients** mỗi giao dịch
- Nếu > 500, cần chia thành nhiều batch

### 2. Gas Optimization
- Ước tính gas: ~50,000 + (recipients.length × 25,000)
- Với 500 recipients: ~12,550,000 gas

### 3. Error Handling
```javascript
const errorMessages = {
  'InvalidTokenAddress': 'Địa chỉ token không hợp lệ',
  'NoRecipientsProvided': 'Danh sách recipients trống',
  'TooManyRecipients': 'Vượt quá 500 recipients',
  'InvalidRecipientAddress': 'Địa chỉ recipient không hợp lệ',
  'InvalidAmount': 'Amount phải > 0',
  'InsufficientAllowance': 'Chưa approve đủ token',
  'TransferFailed': 'Transfer thất bại'
};
```

## 📝 Checklist Trước Khi Thực Hiện

- [ ] Xác định đúng địa chỉ token contract
- [ ] Lấy đúng decimals của token
- [ ] Validate tất cả địa chỉ recipients
- [ ] Tính đúng tổng amount cần approve
- [ ] Kiểm tra user có đủ balance
- [ ] Approve đủ allowance cho MultiSend
- [ ] Validate số lượng recipients ≤ 500
- [ ] Ước tính gas fee

## 🎯 Ví Dụ Thực Tế

### Gửi USDT (decimals = 6)
```javascript
const recipients = [
  { wallet: "0x111...", amount: ethers.parseUnits("100", 6) },    // 100 USDT
  { wallet: "0x222...", amount: ethers.parseUnits("250.5", 6) },  // 250.5 USDT
  { wallet: "0x333...", amount: ethers.parseUnits("50", 6) }      // 50 USDT
];

// Tổng cần approve: 400.5 USDT = 400,500,000 (đơn vị wei)
const totalApprove = ethers.parseUnits("400.5", 6);
```

### Gửi Token thông thường (decimals = 18)
```javascript
const recipients = [
  { wallet: "0x111...", amount: ethers.parseEther("100") },    // 100 tokens
  { wallet: "0x222...", amount: ethers.parseEther("250.5") },  // 250.5 tokens
  { wallet: "0x333...", amount: ethers.parseEther("50") }      // 50 tokens
];

// Tổng cần approve: 400.5 tokens
const totalApprove = ethers.parseEther("400.5");
```