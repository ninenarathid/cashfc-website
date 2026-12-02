import { describe, expect, it } from "vitest";
import {
  crc16, fmtPromptpay, hasGameWords, left, maskPromptpay, promptpayPayload, saleState,
  slipRef, stepOf, todo, validPromptpay, errorText, type Listing,
} from "@/lib/bazaar";

describe("PromptPay QR", () => {
  it("uses CRC-16/CCITT-FALSE", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("puts a phone number in as 0066 and the amount with two decimals", () => {
    // The fields in promptpay-qr's order; the checksum cross-checked with
    // Python's binascii.crc_hqx(payload, 0xffff).
    expect(promptpayPayload("081-234-5678", 4.22))
      .toBe("00020101021229370016A000000677010111011300668123456785802TH530376454044.2263045D49");
  });
  it("takes a national id and an e-wallet as they are", () => {
    expect(promptpayPayload("1234567890123", 5000)).toContain("02131234567890123");
    expect(promptpayPayload("123456789012345", 1)).toContain("0315123456789012345");
    const p = promptpayPayload("0812345678", 2500);
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
  it("knows the numbers the database takes", () => {
    expect(validPromptpay("081-234-5678")).toBe(true);
    expect(validPromptpay("1234567890123")).toBe(true);
    expect(validPromptpay("12345")).toBe(false);
    expect(fmtPromptpay("0812345678")).toBe("081-234-5678");
    expect(maskPromptpay("0812345678")).toBe("xxx-xxx-5678");
  });
});

describe("a slip's reference", () => {
  it("is tag 02 inside tag 00", () => {
    const inner = "0006000001" + "0103014" + "0225" + "2022121451d5ffFQr2dX6rX7Y";
    const qr = `00${inner.length}${inner}5102TH91041B5F`;
    expect(slipRef(qr)).toBe("2022121451d5ffFQr2dX6rX7Y");
  });
  it("is nothing for another QR or nonsense", () => {
    expect(slipRef(promptpayPayload("0812345678", 10))).toBeNull();
    expect(slipRef("hello")).toBeNull();
    expect(slipRef(null)).toBeNull();
  });
});

describe("listings and deals", () => {
  const l = { qty: 2, held: 1, sold: 1, status: "open", ends_at: new Date(Date.now() + 86400e3).toISOString() } as Listing;
  it("counts what is left and says how it stands", () => {
    expect(left(l)).toBe(0);
    expect(saleState(l)).toBe("reserved");
    expect(saleState({ ...l, held: 0 })).toBe("sale");
    expect(saleState({ ...l, held: 0, sold: 2 })).toBe("sold");
  });
  it("puts each status on one of four marks", () => {
    expect(stepOf("asked")).toBe(0);
    expect(stepOf("accepted")).toBe(1);
    expect(stepOf("sent")).toBe(2);
    expect(stepOf("done")).toBe(3);
    expect(stepOf("disputed", "paid")).toBe(2);
  });
  it("gives each side one thing to do", () => {
    expect(todo({ status: "asked" }, "seller")).toBe("accept");
    expect(todo({ status: "accepted" }, "buyer")).toBe("pay");
    expect(todo({ status: "paid" }, "seller")).toBe("confirm");
    expect(todo({ status: "confirmed" }, "buyer")).toBe("receive");
    expect(todo({ status: "sent" }, "seller")).toBe("wait");
    expect(todo({ status: "disputed" }, "judge")).toBe("settle");
  });
  it("refuses game goods the way the database does", () => {
    expect(hasGameWords("ขาย Gil 10M")).toBe(true);
    expect(hasGameWords("แถม popoto")).toBe(true);
    expect(hasGameWords("รับจ้างลงดัน")).toBe(true);
    expect(hasGameWords("บัตรคอนเสิร์ต Moonlight Fest")).toBe(false);
    expect(hasGameWords("gilded frame")).toBe(false);
  });
  it("turns a database error into words", () => {
    expect(errorText({ message: "bazaar:game_goods" }, "th")).toContain("popoto");
    expect(errorText({ message: "boom" }, "en")).toBe("That didn't work. Try again.");
  });
});
