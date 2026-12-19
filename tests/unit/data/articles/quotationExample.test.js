import { test } from 'vitest';
import assert from 'node:assert/strict';
import { quotationCopy, quotationFacts, quotationRows } from '@/data/articles/quotationExample.js';

// The labels and notes in both languages, from the brief of the supplier quotation guide.
test('every label, heading and note has its English and Vietnamese text, and the rows read as the brief says', () => {
  const texts = [...quotationRows.map(row => row.label), ...quotationCopy.head, quotationCopy.caption, quotationCopy.included, quotationCopy.total, quotationCopy.note];
  for (const text of texts) assert.ok(text.en?.trim() && text.vi?.trim(), JSON.stringify(text));
  assert.deepEqual(quotationRows.map(row => row.label.en), [
    'Quoted unit price', 'Ocean freight', 'Buyer-arranged insurance', 'Payment fees and financing', 'Assumed additional inspection and handling costs borne by the buyer',
  ]);
  assert.deepEqual(quotationRows.map(row => row.label.vi), [
    'Đơn giá chào', 'Cước biển', 'Bảo hiểm do người mua bố trí', 'Phí thanh toán và chi phí vốn', 'Chi phí kiểm định và xử lý bổ sung giả định do người mua chịu',
  ]);
  assert.deepEqual([quotationCopy.total.en, quotationCopy.total.vi], ['Total illustrated costs', 'Tổng các khoản chi phí minh họa']);
});

// The brief withdrew the invented quality-risk probabilities and the quality discount: nothing in the data describes a supplier's performance.
test('the example states no probability, discount or supplier performance', () => {
  const everything = JSON.stringify([quotationRows, quotationCopy]);
  assert.doesNotMatch(everything, /1 in 8|1 in 40|1 trên 8|1 trên 40|probab|xác suất|discount|chiết khấu|expected|kỳ vọng/i);
  assert.match(quotationCopy.note.en, /fictional/);
  assert.match(quotationCopy.note.vi, /giả định/);
});

test('the facts are derived from the rows: nothing is typed twice', () => {
  const column = key => quotationRows.reduce((sum, row) => sum + (row[key] ?? 0), 0);
  assert.equal(quotationFacts.totalA, column('a'));
  assert.equal(quotationFacts.totalB, column('b'));
  assert.equal(quotationFacts.difference, quotationFacts.totalA - quotationFacts.totalB);
  assert.equal(quotationFacts.gap, quotationRows[0].b - quotationRows[0].a);
  assert.equal(quotationFacts.alternativeA, quotationFacts.totalA - quotationRows.find(row => row.id === 'inspection').a);
  assert.equal(quotationFacts.alternativeDifference, quotationFacts.totalB - quotationFacts.alternativeA);
  // Both without their own assumed inspection and handling costs: 257 against 259, and the two costs are the table's own cells.
  const inspection = quotationRows.find(row => row.id === 'inspection');
  assert.deepEqual([quotationFacts.inspectionA, quotationFacts.inspectionB], [inspection.a, inspection.b]);
  assert.equal(quotationFacts.alternativeB, quotationFacts.totalB - inspection.b);
  assert.equal(quotationFacts.alternativeBothDifference, quotationFacts.alternativeB - quotationFacts.alternativeA);
  // The three readings are distinct: B is lower as assumed (by 2), A is lower in each of the other two (by 3 and by 2).
  assert.deepEqual([quotationFacts.difference, quotationFacts.alternativeDifference, quotationFacts.alternativeBothDifference], [2, 3, 2]);
  assert.deepEqual([quotationFacts.alternativeA, quotationFacts.alternativeB], [257, 259]);
});
