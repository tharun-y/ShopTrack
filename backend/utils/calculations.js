/**
 * Financial calculation utilities for accurate profit/loss and inventory valuation
 */

/**
 * Calculate weighted average cost for inventory
 * @param {Number} currentQuantity - Current stock quantity
 * @param {Number} currentAverageCost - Current average cost per unit
 * @param {Number} newQuantity - Quantity being added
 * @param {Number} newUnitCost - Cost per unit of new quantity
 * @returns {Number} New weighted average cost
 */
export const calculateWeightedAverageCost = (currentQuantity, currentAverageCost, newQuantity, newUnitCost) => {
  const totalCurrentValue = currentQuantity * currentAverageCost;
  const totalNewValue = newQuantity * newUnitCost;
  const totalQuantity = currentQuantity + newQuantity;
  
  if (totalQuantity === 0) return 0;
  
  return (totalCurrentValue + totalNewValue) / totalQuantity;
};

/**
 * Calculate Cost of Goods Sold
 * @param {Number} quantity - Quantity sold
 * @param {Number} averageCost - Average cost per unit at time of sale
 * @returns {Number} Total COGS
 */
export const calculateCOGS = (quantity, averageCost) => {
  return quantity * averageCost;
};

/**
 * Calculate gross profit from a sale
 * @param {Number} totalSaleAmount - Total sale revenue
 * @param {Number} cogs - Cost of goods sold
 * @returns {Number} Gross profit
 */
export const calculateGrossProfit = (totalSaleAmount, cogs) => {
  return totalSaleAmount - cogs;
};

/**
 * Calculate net profit
 * @param {Number} grossProfit - Gross profit
 * @param {Number} operatingExpenses - Total operating expenses
 * @returns {Number} Net profit (can be negative for loss)
 */
export const calculateNetProfit = (grossProfit, operatingExpenses) => {
  return grossProfit - operatingExpenses;
};

/**
 * Calculate payment status based on amounts
 * @param {Number} totalAmount - Total amount owed
 * @param {Number} amountPaid - Amount already paid
 * @returns {String} Payment status: 'paid', 'partially_paid', or 'pending'
 */
export const calculatePaymentStatus = (totalAmount, amountPaid) => {
  if (amountPaid >= totalAmount) return 'paid';
  if (amountPaid > 0) return 'partially_paid';
  return 'pending';
};

/**
 * Calculate inventory value
 * @param {Number} quantity - Available quantity
 * @param {Number} averageCost - Average cost per unit
 * @returns {Number} Total inventory value
 */
export const calculateInventoryValue = (quantity, averageCost) => {
  return quantity * averageCost;
};
