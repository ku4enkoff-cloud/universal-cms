# Техническое задание: универсальная CMS-админ-панель

Источник: запрос пользователя в Project «admin panel». Полный текст ТЗ сохранён для рабочих агентов и сверки критериев готовности.

## Кратко

Универсальная CMS (не e-commerce) для многостраничных корпоративных/услуговых/B2B/каталожных сайтов и лендингов.

**Две части:** CMS Core (контент, настройки, пользователи, медиа, SEO, формы, API) + Frontend Template (получает контент через API). Ядро не зависит от дизайна сайта.

## Модули

1. Страницы (CRUD, иерархия, slug, черновики, preview, schedule, SEO)
2. Универсальные блоки (hero, text, gallery, services, FAQ, CTA, HTML и др.) — независимы от шаблона
3. Custom Post Types (услуги, кейсы, новости, отзывы и т.д. — настраиваемые)
4. Меню (несколько локаций, DnD, API)
5. Медиабиблиотека (upload, folders, WebP/thumbs)
6. SEO (глобально + per-entity, sitemap, robots, redirects)
7. Формы и заявки
8. Site Settings
9. Пользователи и роли (Super Admin, Administrator, Editor, Content Manager)
10. REST API v1 + OpenAPI + AI_INTEGRATION.md + Template Adapter

## Стек (если с нуля)

- Backend: Node.js, TypeScript, NestJS, PostgreSQL, Prisma
- Admin: React, TypeScript, Vite/Next, Tailwind, shadcn/ui, RHF, Zod, TanStack Query, dnd-kit

## Этапы

1. Архитектура → 2. CMS Core → 3. Админка → 4. SEO → 5. API → 6. Template Adapter → 7. Тестирование

## Вне скоупа

Корзина, оплата, склад, заказы, маркетплейсы, Webflow-подобный конструктор.

Полный текст исходного ТЗ (разделы 1–17) — в сообщении пользователя; при расхождении приоритет у исходного ТЗ.
