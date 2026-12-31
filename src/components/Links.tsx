import { Fragment } from "react";
import { links } from "@/data/site";

export const Links = () =>
  links.map(({ label, href }, i) => (
    <Fragment key={href}>{i > 0 && ", "}<a href={href}>{label}</a></Fragment>
  ));
