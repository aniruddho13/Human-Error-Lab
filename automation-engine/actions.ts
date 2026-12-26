import { catalog, samples, type Requirements } from "../shared/catalog";
import { type Driver, wait } from "./browser";
export async function act(
  d: Driver,
  id: number,
  token: string,
  req: Requirements,
  history: number[],
  override?: string,
) {
  const item = catalog[id],
    expected = override || item.expected;
  const click = async (button: string) => {
    await d.click(button);
    await d.idle();
  };
  const input = async (value: string, kind = "text") => {
    await d.select(kind);
    await d.fill("field", value);
    await click("validate");
    return d.read("result");
  };
  const until = async (field: string, text: string) => {
    for (let retry = 0; retry < 35; retry++) {
      if ((await d.read(field)) === text) return text;
      await wait(60);
    }
    return d.read(field);
  };
  let actual = "",
    signature = item.signature || "scenario-" + id;
  switch (id) {
    case 0:
      await click("pay");
      actual = await d.read("orders");
      break;
    case 1:
      await d.click("pay", true);
      await d.idle();
      actual = await d.read("orders");
      break;
    case 2:
      for (let i = 0; i < 3; i++) await d.click("send");
      await d.idle();
      actual = await d.read("responses");
      break;
    case 3:
      await click("review");
      actual = await until("title", "Review cart");
      await d.navigate("back");
      break;
    case 4:
      await click("load");
      await click("select");
      actual = await d.read("notice");
      break;
    case 5:
      await click("disabled");
      actual = await d.read("notice");
      break;
    case 6:
    case 7:
      await d.fill("note", "Leave at gate");
      await click("review");
      await until("title", "Review cart");
      await d.navigate("back");
      await until("title", "Delivery details");
      if (id === 7) {
        await d.navigate("forward");
        actual = await until("title", "Review cart");
        await d.navigate("back");
      } else actual = await d.read("note");
      break;
    case 8:
      await d.fill("note", "Leave at gate");
      await d.navigate("reload");
      actual = await d.read("note");
      break;
    case 9:
      await d.reopen();
      actual = await d.read("cart");
      break;
    case 10:
      await d.secondary();
      await click("add1");
      await d.original();
      await wait(180);
      actual = await d.read("cart");
      break;
    case 11:
      actual = await input("  " + samples.name + "  ");
      break;
    case 12:
      if (
        req.mobile &&
        (await input(samples.phone, "phone")) !== "Valid mobile"
      ) {
        actual = "Invalid mobile";
        break;
      }
      actual = await input(samples.digits, "digits");
      break;
    case 13:
      actual = await input(samples.address);
      break;
    case 14:
      actual = await input("12051205", "postcode");
      break;
    case 15:
      if (
        (await input(samples.date, "date")) !== "Valid date" ||
        (await input(samples.english, "date")) !== "Valid date"
      ) {
        actual = "Local date rejected";
        break;
      }
      actual = await input("2026-31-15", "date");
      break;
    case 16:
      actual = await input("");
      break;
    case 17:
      actual = await input("bookkkk");
      break;
    case 18:
      actual = await input("sAvE", "voucher");
      break;
    case 19:
      actual = await input("Gate 2\nFloor 3");
      if (history.includes(28)) signature = "mobile-lines";
      break;
    case 20:
      actual = await input("ab".repeat(90));
      break;
    case 21:
      await click("offline");
      await click("save");
      actual = await d.read("notice");
      await click("offline");
      break;
    case 22:
      await click("slow");
      await click("estimate");
      actual = await until("quote", "Estimate ready");
      break;
    case 23:
      await d.click("estimate");
      await d.navigate("reload");
      await click("estimate");
      actual = await until("quote", "Estimate ready");
      break;
    case 24:
      await d.fill("draft", "Recent draft");
      await wait(200);
      await d.close();
      await d.start(token);
      actual = await d.read("draft");
      break;
    case 25:
      await click("timeout");
      await until("notice", "Timed out");
      await click("retry");
      actual = await d.read("orders");
      break;
    case 26:
      await click("expire");
      await click("save");
      actual = await d.read("notice");
      break;
    case 27:
    case 29: {
      const field = id === 27 ? "name" : "address";
      await d.fill(field, "Old entry");
      await d.secondary();
      await d.fill(field, "New address");
      await click("save" + field);
      await d.original();
      await click("save" + field);
      actual = await d.read(id === 27 ? "notice" : field);
      break;
    }
    case 28:
      await d.fill("note", "Phone checkout");
      await d.narrow();
      actual =
        (await d.read("pay")) === "Confirm payment"
          ? "Payment visible"
          : "Payment hidden";
      break;
    case 30:
      if (history.includes(22)) signature = "delayed-repeat";
      await click("pay");
      await d.navigate("reload");
      await click("repeat");
      actual = await d.read("orders");
      break;
    default:
      throw Error("Unknown scenario");
  }
  const skipped = item.requirement && !req[item.requirement];
  const status = skipped
    ? "skipped"
    : actual.normalize() === expected.normalize()
      ? "passed"
      : "failed";
  return {
    actual: actual || "(empty)",
    expected,
    status,
    signature: status === "failed" ? signature : null,
    classification: status === "failed" ? item.classification : null,
  };
}
