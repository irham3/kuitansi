/** A failure whose message was written for the visitor. Any other error is explained in general words. */
export class Plain extends Error {
  override name = "Plain";
}
