import { scopeTemp } from "../test/helpers/tmp-scope";

/** Every folder the browser tests make goes under one folder of this run, removed when the run ends (10b, `scopeTemp`). */
export default function setup(): () => void {
  return scopeTemp();
}
