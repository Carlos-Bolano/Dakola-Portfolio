import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

const loaders = {
  en: () => import("../../../messages/en.json").then((m) => m.default),
  es: () => import("../../../messages/es.json").then((m) => m.default),
};

export default getRequestConfig(async ({ locale: requested }) => {
  let locale = requested;
  if (!locale) {
    const param = await rootParams.locale();
    if (!hasLocale(routing.locales, param)) notFound();
    locale = param;
  }
  if (!hasLocale(routing.locales, locale)) notFound();
  return { locale, messages: await loaders[locale]() };
});
