/* Question-bank helpers.
 *  mc(mod, lo, question, correct, [wrong, wrong, wrong], explanation)   multiple choice
 *  tf(mod, lo, statement, true|false, explanation)                       true / false
 *  fc(mod, lo, question, answer)                                          open flashcard (recall, then reveal)
 *  mod = module code (see MODULES), lo = syllabus learning-objective code(s), e.g. "2E" or "2E,3B"
 *  Add a trailing "*" argument-free flag by passing {upd:true} as last param for "beyond the 2022 notes" items.
 */
(function () {
  const QB = (window.QB = []);

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function push(o) {
    o.id = o.mod + "-" + hash(o.q);
    QB.push(o);
  }
  function opts(extra) {
    return extra && typeof extra === "object" && !Array.isArray(extra) ? extra : {};
  }
  window.QBH = {
    mc(mod, lo, q, a, wrong, e, x) {
      push(Object.assign({ type: "mc", mod, lo, q, a, w: wrong, e }, opts(x)));
    },
    tf(mod, lo, q, val, e, x) {
      push(Object.assign({ type: "mc", mod, lo, q: "True or false? " + q, a: val ? "True" : "False", w: [val ? "False" : "True"], e, tf: true }, opts(x)));
    },
    fc(mod, lo, q, a, x) {
      push(Object.assign({ type: "fc", mod, lo, q, a }, opts(x)));
    },
  };

  window.MODULES = {
    "01": "01 Professional judgement, ethics & values",
    "02": "02 Practice & appointment",
    "03": "03 Contracts & contract law",
    "04": "04 Legal & liabilities",
    "05": "05 Pre-contract & tendering",
    "06": "06 Planning",
    "07A": "07A EIA",
    "07B": "07B LVIA",
    "08": "08 Environment",
    "09A": "09A Contract admin",
    "09B": "09B Delays & disputes",
    CDM: "CDM workshop",
    PW: "Planning workshop",
    QQ: "QQ workshop",
    CCS: "Contract case studies",
    OL: "Syllabus overlaps",
  };
  window.MODULE_ORDER = ["01", "02", "03", "04", "05", "06", "07A", "07B", "08", "09A", "09B", "CDM", "PW", "QQ", "CCS", "OL"];
})();
