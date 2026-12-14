import "server-only";
import { cache } from "react";
import { bundledClosedFirms, bundledFirms, bundledSiteFaqs } from "@/lib/bundled-data";
import {
  parseDefunctFirm,
  parsePropFirm,
  parseSiteFaq,
  type DefunctFirm,
  type PropFirm,
  type SiteFaq,
} from "@/lib/schema";

/**
 * 读取 data/firms/ 下全部 JSON，并用 Zod 校验。仅可在服务端调用。
 * 用 React cache() 做请求级去重：同一次渲染里 layout / page 都会调用，
 * 避免重复读盘和重复校验。
 *
 * 任意一步失败都返回已成功的数据（或空数组），绝不抛到页面层。
 */
export const getAllFirms = cache((): PropFirm[] => {
  const results: PropFirm[] = [];
  for (const { fileName, data } of bundledFirms) {
    try {
      results.push(parsePropFirm(data));
    } catch (err) {
      console.error("[data] Skipping invalid firm file:", fileName, err);
    }
  }
  return results.sort((a, b) => a.basic.name.localeCompare(b.basic.name, "en"));
});

export function getFirmBySlug(slug: string): PropFirm | undefined {
  return getAllFirms().find((firm) => firm.slug === slug);
}

export function getFirmSlugs(): string[] {
  return getAllFirms().map((firm) => firm.slug);
}

/**
 * 读取 data/closed_firms.json（Boneyard 黑名单，单文件、非逐平台目录）。
 * 同样逐条容错：坏条目跳过，不让整页 500。
 */
export const getAllDefunctFirms = cache((): DefunctFirm[] => {
  if (!Array.isArray(bundledClosedFirms)) {
    console.error("[data] closed_firms.json is not an array");
    return [];
  }
  const results: DefunctFirm[] = [];
  for (const entry of bundledClosedFirms) {
    try {
      results.push(parseDefunctFirm(entry));
    } catch (err) {
      console.error("[data] Skipping invalid closed-firm entry:", err);
    }
  }
  return results.sort((a, b) => b.closedDate.localeCompare(a.closedDate));
});

export const getAllSiteFaqs = cache((): SiteFaq[] => {
  if (!Array.isArray(bundledSiteFaqs)) {
    console.error("[data] faqs.json is not an array");
    return [];
  }
  const results: SiteFaq[] = [];
  for (const entry of bundledSiteFaqs) {
    try {
      results.push(parseSiteFaq(entry));
    } catch (err) {
      console.error("[data] Skipping invalid site FAQ entry:", err);
    }
  }
  return results;
});
