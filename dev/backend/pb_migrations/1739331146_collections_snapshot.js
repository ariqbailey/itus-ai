/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const snapshot = [
    {
      "id": "_pb_users_auth_",
      "created": "2023-09-23 20:16:37.051Z",
      "updated": "2025-02-12 01:54:13.759Z",
      "name": "users",
      "type": "auth",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "users_avatar",
          "name": "avatar",
          "type": "file",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "maxSize": 5242880,
            "mimeTypes": [
              "image/jpeg",
              "image/png",
              "image/svg+xml",
              "image/gif",
              "image/webp"
            ],
            "thumbs": null,
            "protected": false
          }
        },
        {
          "system": false,
          "id": "gccc7v9c",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "id = @request.auth.id || (member.company = @request.auth.member.company && @request.auth.member.isAdmin = true)",
      "viewRule": "id = @request.auth.id || (@request.auth.member.company = member.company && @request.auth.member.isAdmin = true)",
      "createRule": "@request.data.member.company = @request.auth.member.company && @request.auth.member.isAdmin = true",
      "updateRule": "member.company = @request.auth.member.company && @request.auth.member.isAdmin = true",
      "deleteRule": "@request.auth.member.company = member.company && @request.auth.member.isAdmin = true",
      "options": {
        "allowEmailAuth": true,
        "allowOAuth2Auth": false,
        "allowUsernameAuth": true,
        "exceptEmailDomains": null,
        "manageRule": null,
        "minPasswordLength": 8,
        "onlyEmailDomains": null,
        "requireEmail": true
      }
    },
    {
      "id": "43rcxg0rwykro9f",
      "created": "2023-10-01 22:15:28.575Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "companies",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "rep544z1",
          "name": "name",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "e3ffh7g0",
          "name": "logo",
          "type": "file",
          "required": false,
          "presentable": true,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "maxSize": 5242880,
            "mimeTypes": [
              "image/jpeg",
              "image/png"
            ],
            "thumbs": [],
            "protected": false
          }
        },
        {
          "system": false,
          "id": "qkgcklam",
          "name": "coreServices",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "tfkbzqoi",
          "name": "operationalChallenges",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "c0qqnhs5",
          "name": "aiIntegrationGoals",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "nq510xlr",
          "name": "systemPrompt",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "jzr8yz3g",
          "name": "website",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.company.id = id",
      "viewRule": "@request.auth.member.company.id = id",
      "createRule": null,
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "qd4jyha4kh6qluw",
      "created": "2023-10-01 22:19:37.933Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "members",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "t5ttwutv",
          "name": "name",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "sga0zpvv",
          "name": "isAdmin",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "incbjh22",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "drxjygzg",
          "name": "email",
          "type": "email",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "exceptDomains": null,
            "onlyDomains": null
          }
        },
        {
          "system": false,
          "id": "r8p0dm4b",
          "name": "status",
          "type": "select",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "values": [
              "inactive",
              "pending",
              "active"
            ]
          }
        },
        {
          "system": false,
          "id": "dugpv1n0",
          "name": "role",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "56ufzlz4",
          "name": "department",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "db9ws4bb",
          "name": "responsibilities",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "diihps36",
          "name": "systemPrompt",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "67wejn1m",
          "name": "responseCharacter",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "g3lud5je",
          "name": "picture",
          "type": "file",
          "required": false,
          "presentable": true,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "maxSize": 5242880,
            "mimeTypes": [
              "image/png",
              "image/jpeg"
            ],
            "thumbs": [],
            "protected": false
          }
        },
        {
          "system": false,
          "id": "dgv7xm8v",
          "name": "tags",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sj7azouo3wlifj8",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": null,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "vsjgngwe",
          "name": "recommendedQuestions",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.isAdmin = true && @request.auth.member.company.id = company",
      "viewRule": "@request.auth.member.id = id || (@request.auth.member.isAdmin = true && @request.auth.member.company.id = company)",
      "createRule": "@request.auth.member.isAdmin = true && @request.auth.member.company = company",
      "updateRule": "@request.auth.member.isAdmin = true && @request.auth.member.company = company",
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "lzm21hqq3w6qio9",
      "created": "2023-10-01 22:19:59.123Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "messages",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "3lpwp3uh",
          "name": "messageContent",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "nkzlqsjo",
          "name": "responseContent",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "uwe8me98",
          "name": "chat",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sw3lcxqcgdtf101",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "lveqgotq",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "iqxndf7i",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "xpfw2ryl",
          "name": "flagsTriggered",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "hx09if1a",
          "name": "flaggedMessages",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "0o16mkku1jw7s7g",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": null,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "d4wdyg3r",
          "name": "shareClone",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "smnmkdjo",
          "name": "document",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "ab6u981hdhrle4y",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "member = @request.auth.member || (shareClone = true && @request.auth.member.company = company) || (@request.auth.member.isAdmin = true && @request.auth.member.company = company)",
      "viewRule": "member = @request.auth.member || (@request.auth.member.isAdmin = true && @request.auth.member.company = company)",
      "createRule": "member = @request.auth.member && company = @request.auth.member.company",
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "oafzcv40h6osjtu",
      "created": "2023-10-09 00:28:07.844Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "flags",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "oobla7ij",
          "name": "name",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "dznwpsod",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "dnxjgvmh",
          "name": "errorMessage",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "1hliu7fk",
          "name": "keywords",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.company = company",
      "viewRule": "@request.auth.member.company = company",
      "createRule": "@request.auth.member.isAdmin = true && (@request.data.company = @request.auth.member.company)",
      "updateRule": "@request.auth.member.isAdmin = true && (company = @request.auth.member.company)",
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "sw3lcxqcgdtf101",
      "created": "2023-10-09 00:38:19.745Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "chats",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "jhcxuivk",
          "name": "name",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "j21vos76",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "ublzfctc",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "xuixibqt",
          "name": "latestMessage",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "lzm21hqq3w6qio9",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "zgjfhtal",
          "name": "deleted",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "0rcjfd2t",
          "name": "sharedIds",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sw3lcxqcgdtf101",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": null,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "vvmwoxqo",
          "name": "shareClone",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "snvnni0u",
          "name": "conversation",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "zifo6moi",
          "name": "collections",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "g0gpq40x38ml0jv",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": null,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "(member = @request.auth.member && deleted = false) || (@request.auth.member.isAdmin = true && @request.auth.member.company = company)",
      "viewRule": "(member = @request.auth.member && deleted = false) || (@request.auth.member.isAdmin = true && @request.auth.member.company = company)",
      "createRule": "member = @request.auth.member && company = @request.auth.member.company",
      "updateRule": "member = @request.auth.member",
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "0o16mkku1jw7s7g",
      "created": "2023-11-02 02:05:52.500Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "flaggedMessages",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "tc32l9pt",
          "name": "keywords",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "bt5t8148",
          "name": "flag",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "oafzcv40h6osjtu",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "wro3cznh",
          "name": "message",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "lzm21hqq3w6qio9",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "97ovigkp",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "cbfuorzq",
          "name": "chat",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sw3lcxqcgdtf101",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "7ysu005b",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "member = @request.auth.member || (@request.auth.member.isAdmin = true && @request.auth.member.company = company)",
      "viewRule": "member = @request.auth.member || (@request.auth.member.isAdmin = true && @request.auth.member.company = company)",
      "createRule": "member = @request.auth.member",
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "xv5shivmipdoiif",
      "created": "2023-11-15 04:03:47.276Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "mailingList",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "varrpemw",
          "name": "email",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "pxju2q3l",
          "name": "source",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        }
      ],
      "indexes": [],
      "listRule": null,
      "viewRule": null,
      "createRule": "",
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "26gfwij1ipoimtv",
      "created": "2023-11-19 03:31:24.366Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "invites",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "aiwq6rj2",
          "name": "token",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "afxbhivi",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "xx8oai3q",
          "name": "active",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [
        "CREATE UNIQUE INDEX `idx_MlrdBTc` ON `invites` (`token`)"
      ],
      "listRule": null,
      "viewRule": null,
      "createRule": null,
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "v35aon7cwzxidcf",
      "created": "2023-12-04 02:58:17.321Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "companySettings",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "bo4idyme",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "hgkitpia",
          "name": "fuzzyMatching",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "8ivgkequ",
          "name": "fuzzyMatchingSimilarityThreshold",
          "type": "number",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "noDecimal": false
          }
        },
        {
          "system": false,
          "id": "ebewidab",
          "name": "aiModel",
          "type": "select",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "values": [
              "gpt-4-turbo",
              "gpt-4o",
              "gpt-4o-mini"
            ]
          }
        },
        {
          "system": false,
          "id": "z22jkj9o",
          "name": "webSearching",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.company = company && @request.auth.member.isAdmin = true",
      "viewRule": "@request.auth.member.company = company && @request.auth.member.isAdmin = true",
      "createRule": null,
      "updateRule": "@request.auth.member.company = company && @request.auth.member.isAdmin = true && @request.data.company:isset = false",
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "3tbfcly16skqqb7",
      "created": "2023-12-11 20:56:38.973Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "templateRules",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "twqus77i",
          "name": "name",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "tqvvisz4",
          "name": "errorMessage",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "zhlahcb4",
          "name": "keywords",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [],
      "listRule": "",
      "viewRule": "",
      "createRule": null,
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "778tb7kk41f5ff6",
      "created": "2023-12-12 02:51:46.339Z",
      "updated": "2025-02-12 01:54:13.761Z",
      "name": "companyInsights",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "xjy9u7xv",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "vlqhzxi6",
          "name": "ThirtyDayMessagesSent",
          "type": "number",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "noDecimal": false
          }
        },
        {
          "system": false,
          "id": "65cydeb0",
          "name": "ThirtyDayTokensSent",
          "type": "number",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "noDecimal": false
          }
        },
        {
          "system": false,
          "id": "ol85vd4b",
          "name": "ThirtyDayTokensRecieved",
          "type": "number",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "noDecimal": false
          }
        },
        {
          "system": false,
          "id": "ltbdowxq",
          "name": "ThirtyDayFlagsTriggered",
          "type": "number",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "noDecimal": false
          }
        },
        {
          "system": false,
          "id": "gep1ikgp",
          "name": "dailyData",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "brzbeeda",
          "name": "userStatistics",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "h0hhxqus",
          "name": "flaggedKeywordStatistics",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [],
      "listRule": null,
      "viewRule": null,
      "createRule": null,
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "sj7azouo3wlifj8",
      "created": "2024-02-29 01:12:43.219Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "tags",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "fs9shdqb",
          "name": "name",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "s6teigpt",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.company = company",
      "viewRule": "@request.auth.member.company = company",
      "createRule": "@request.auth.member.company = company && @request.auth.member.isAdmin = true",
      "updateRule": "@request.auth.member.company = company && @request.auth.member.isAdmin = true",
      "deleteRule": "@request.auth.member.company = company && @request.auth.member.isAdmin = true",
      "options": {}
    },
    {
      "id": "ab6u981hdhrle4y",
      "created": "2024-03-22 16:37:37.256Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "files",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "vbkluv3c",
          "name": "fileText",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "eqs1xcwp",
          "name": "fileTitle",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "srijwwph",
          "name": "file",
          "type": "file",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "maxSize": 52428800,
            "mimeTypes": [],
            "thumbs": [],
            "protected": false
          }
        },
        {
          "system": false,
          "id": "xxlxkpca",
          "name": "chat",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sw3lcxqcgdtf101",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "unnpfylg",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "ehbqlbvk",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "p0ujuadz",
          "name": "content",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "drhhyxmi",
          "name": "collections",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "g0gpq40x38ml0jv",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": null,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member = member || (@request.auth.member.company = company && @request.auth.member.isAdmin = true)",
      "viewRule": "@request.auth.member = member  || (@request.auth.member.company = company && @request.auth.member.isAdmin = true)",
      "createRule": "member = @request.auth.member && company = @request.auth.member.company",
      "updateRule": "member = @request.auth.member && company = @request.auth.member.company",
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "yv1fry5qejb3fco",
      "created": "2024-03-27 02:40:22.711Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "companyFeatureAccess",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "0nb5cgge",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "xmfjbff1",
          "name": "fileUploading",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "byydrm9r",
          "name": "whiteLabelChat",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.company = company",
      "viewRule": "@request.auth.member.company = company",
      "createRule": null,
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "g0gpq40x38ml0jv",
      "created": "2024-10-31 02:22:29.433Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "collections",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "tlp55bqq",
          "name": "collection",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "jpaqyqso",
          "name": "collectionType",
          "type": "select",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "values": [
              "member",
              "tag",
              "chat",
              "company"
            ]
          }
        },
        {
          "system": false,
          "id": "zaleggvx",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "quk27zzg",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "s8jnkwfq",
          "name": "chat",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sw3lcxqcgdtf101",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "3zpzvnix",
          "name": "tag",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "sj7azouo3wlifj8",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member.company.id = company.id && (member = null || @request.auth.member.id = member.id)",
      "viewRule": "@request.auth.member.company.id = company.id && (member = null || @request.auth.member.id = member.id)",
      "createRule": "@request.auth.member.company.id = company.id && (member = null || @request.auth.member.id = member.id) && tag = null",
      "updateRule": "@request.auth.member.company.id = company.id && (member != null && @request.auth.member.id = member.id) && tag = null",
      "deleteRule": "@request.auth.member.company.id = company.id && (member != null && @request.auth.member.id = member.id) && tag = null",
      "options": {}
    },
    {
      "id": "gx9feomop77umia",
      "created": "2024-11-21 02:49:34.953Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "features",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "szrlskd1",
          "name": "feature",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "yndqh456",
          "name": "enabled",
          "type": "bool",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        }
      ],
      "indexes": [],
      "listRule": null,
      "viewRule": null,
      "createRule": null,
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    },
    {
      "id": "3upu04i3y81lxo7",
      "created": "2024-12-10 03:37:21.787Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "feeds",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "kaalvbir",
          "name": "type",
          "type": "select",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "maxSelect": 1,
            "values": [
              "microsoftEmail",
              "companyWebsite"
            ]
          }
        },
        {
          "system": false,
          "id": "5owdbmmg",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "j0vswelj",
          "name": "company",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "43rcxg0rwykro9f",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "tf8aiddd",
          "name": "externalIds",
          "type": "json",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {}
        },
        {
          "system": false,
          "id": "dyj0vlal",
          "name": "correlationId",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        }
      ],
      "indexes": [],
      "listRule": "@request.auth.member = member || (member = null && @request.auth.member.company = company)",
      "viewRule": "@request.auth.member = member || (member = null && @request.auth.member.company = company)",
      "createRule": "@request.auth.member = member || (member = null && @request.auth.member.company = company)",
      "updateRule": "@request.auth.member = member || (member = null && @request.auth.member.company = company)",
      "deleteRule": "@request.auth.member = member || (member = null && @request.auth.member.company = company)",
      "options": {}
    },
    {
      "id": "75eunms9ppmf2td",
      "created": "2024-12-28 06:18:35.208Z",
      "updated": "2025-02-12 01:54:13.762Z",
      "name": "digests",
      "type": "base",
      "system": false,
      "schema": [
        {
          "system": false,
          "id": "r3t5v59g",
          "name": "contentId",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "xsdf9ew8",
          "name": "summaryMarkdown",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "nzagglle",
          "name": "actionItemsMarkdown",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        },
        {
          "system": false,
          "id": "szigyx1s",
          "name": "member",
          "type": "relation",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "collectionId": "qd4jyha4kh6qluw",
            "cascadeDelete": false,
            "minSelect": null,
            "maxSelect": 1,
            "displayFields": null
          }
        },
        {
          "system": false,
          "id": "x9klks5p",
          "name": "correlationId",
          "type": "text",
          "required": false,
          "presentable": false,
          "unique": false,
          "options": {
            "min": null,
            "max": null,
            "pattern": ""
          }
        }
      ],
      "indexes": [],
      "listRule": "member = @request.auth.member",
      "viewRule": "member = @request.auth.member",
      "createRule": "member = @request.auth.member",
      "updateRule": null,
      "deleteRule": null,
      "options": {}
    }
  ];

  const collections = snapshot.map((item) => new Collection(item));

  return Dao(db).importCollections(collections, true, null);
}, (db) => {
  return null;
})
