/**
 * Something that a person has to look at, for example an article without a VAT rate.
 * Every service describes its problems in this form and gives them to reportProblem().
 */
export interface Problem {
  /** Which service found it, for example "products". */
  service: string;
  /**
   * What it is about, so that you can find it: usually a SKU, later also an order number.
   * Never a customer's name or address, because this text ends up in logs and e-mails.
   */
  reference: string;
  /** What is wrong, in one sentence. */
  message: string;
}
