# Task: translate ERO sentences to Simplified Chinese

Input: data/cache/untranslated.json (array of English strings). Output: data/manual/zh.json, an object {"<exact English string>": "<中文>"}.
If zh.json exists keep existing entries and add the missing ones. Touch nothing else. Keys must match the input byte for byte.

Audience: Chinese-speaking parents in Auckland. Faithful, plain, natural; do not soften, strengthen or summarise. Quantifiers must stay
distinct and consistent: less than a third 不到三分之一; less than half 不到一半; small majority 略过半数; the majority 多数;
large majority 大部分; most 绝大多数; almost all 几乎所有. Ratings words: excelling 卓越, doing well 良好, working towards 努力中.
Terms: learners/students 学生; whānau 家庭(whānau); Māori 毛利; Pacific 太平洋裔; hapū/iwi 部落; school board 校董会; curriculum 课程;
curriculum level 课程标准水平; additional needs/complex needs 特殊需求; regular attendance 正常出勤; co-requisite 共同必修要求; NCEA keep.
excellent quality 卓越, high quality 高质量, good quality 良好.
Translate by reading, in your own output: no web services or translation libraries. Validate: JSON parses, every input key present,
no empty values.
