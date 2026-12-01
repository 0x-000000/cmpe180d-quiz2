import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Check, List } from "lucide-react";
import { groups, lessons } from "./data/index.js";

export default function StudyIndex({ view, lesson, questions, position }) {
  const [open, setOpen] = useState(false);
  const learning = view === "learn";
  const label = learning ? "All lessons" : "All questions";
  const title = learning
    ? "Choose a lesson"
    : view === "worked"
      ? "Canvas mock questions"
      : "Practice questions";
  const items = learning ? lessons : questions;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="index-trigger" type="button">
          <List size={17} />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="index-dialog" aria-describedby={undefined}>
        <DialogTitle className="dialog-head">{title}</DialogTitle>
        <div className="index-columns">
          {groups.map((group) => (
            <section key={group.title} data-tone={group.tone}>
              <h3>{group.title}</h3>
              <ul>
                {items.map((item, i) => {
                  if (item.group !== group.title) return null;
                  const selected = learning
                    ? item.id === lesson.id
                    : i === position;
                  return (
                    <li key={i}>
                      <a
                        href={
                          learning
                            ? "#lesson/" + item.id
                            : "#" + view + "/" + (i + 1)
                        }
                        aria-current={selected ? "page" : undefined}
                        onClick={() => setOpen(false)}
                      >
                        {learning ? null : <span>Q{i + 1}</span>}
                        {learning ? item.short : item.title}
                        {selected ? <Check size={14} /> : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
