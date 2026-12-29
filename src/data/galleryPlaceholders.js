// Tiny blurred previews of the gallery photos (16px wide, about 200 bytes each), shown in each
// card while the real photo loads, so the moving rows never show empty cards. Regenerate them
// when a photo in public/images/seminar changes (same file name = same key).
export const galleryPlaceholders = {
  "audience-participation.webp": "data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAABwAgCdASoQAAsAA4BaJQBOkCYwVJXPvMjhwENgAP54megzOD4FfsnKRSj/xGdtzIgaYDllYmqghX5tAeGvj2vtOF9//YM765crPO4i/02Ac6CfjE9qQtUM/Ws1UQAA",
  "award-ceremony.webp": "data:image/webp;base64,UklGRoIAAABXRUJQVlA4IHYAAABQAgCdASoQAAsAA4BaJYgC7AYsFvRwK+IXxAAA/Xj/X9wWmxw5EKJ2X5eC5f2e+LCzFL7nCDCFeBeOte1BwaUaCMvR6gLzgDbR0a9VWIUO32KzVpwWJxM+0TFMkvL5K5GWescROPxhJDShZslOHVDd9/AAAAAA",
  "certificate-awardees.webp": "data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAADQAQCdASoQAAsAA4BaJQAAXMclor4hAAD++IYDcftSgNxBUYeQFZZiySEZG3v2mmH60pGJoeU4asho/+wVbmLdjOhA0di3oFfyQH+2b6bE62tk2HRrhKPa/06fJoAA",
  "child-psychology-session.webp": "data:image/webp;base64,UklGRngAAABXRUJQVlA4IGwAAAAwAgCdASoQAAwAA4BaJZgCdAYwTc/qOETQQAD+84vLbJ3XfTHHf7gGDpu40OFb6YjEeqLYh/9rEPlGrOuLOlkN8QhqJSpfiZhHcZAdMuGRZLKhZjmMLFZLXftGE3l1sNTPtEGeZtkg5+JZYAA=",
  "classroom.webp": "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoQAAYAA4BaJQBOgCKUoe/66sAA/seDWgimmxxYPydBkbtC8btqZ4+kZcxyZIrCy3T0JQdX1GgvhbOn9YIdaATqVIAAAA==",
  "educational-seminar-audience.webp": "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAAAwAgCdASoQAAsAA4BaJQAB8jYnTb936pNsQAD+0S2Q9Tij7ctpnxx4nsIIs2ceNvmyvb3MSSWjkWW/NW9cZS6gSrXfzs9hSZb9KU1y1Q3cd/qNKN9aaSYdeW3Yyvl9/uuwAZcy3gAAAA==",
  "event-attendees.webp": "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAwAgCdASoQAAwAA4BaJaACdAYvDkBXBxHFbAD+zaoiyPkJk1zwjMqvqiCO/o58o3whkGiT1XLRbppvBUm228AXR0ndk7Xn2FukHZj4GhAgGfIOky1pu9+qUFnsOIMKAAA=",
  "event-venue.webp": "data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAAAwAgCdASoQAAwAA4BaJagCdAD8ZMQm24qjcADOOx/xDQqtRlvlEH9wFW8T7S1HBloa9StL4VG0vyXTxn8YcBSjNMy8Ctc9p+Xubq/xRBr6KahbI56iAQIhN65MWeQA",
  "faculty-meeting.webp": "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAAAwAgCdASoQAAwAA4BaJagCdAYvhwG5OHzYmAD+88lcTp3TisTqReWkGsIVruNiDH3XyhCMJeMjRxSgs325TWCp410F2ursCXaPiFn9lKoTqRvzvSk9oW7BH7m8IbZ7jSXLjELmgAA=",
  "group-felicitation.webp": "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAAAwAgCdASoQAAsAA4BaJbACdAD2P4gMHzaRAAD+0c0XL99hjurUbiqdQHrJACylE2juBNiTqhxezvKUtsyf4Ar5T3NabAaWsqgliFTOFXnRC2cvnCAhQ58D3I8SDtNBHNxTOay3oSAAAA==",
  "group-photograph.webp": "data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAABQAgCdASoQAAsAA4BaJZACdIExGBup86FiluAA/veyPTpYZQvkLMSLdN+PXMj9e39T60PJKKDZ9Hryh4nY2GG5Vp9+IhtDD5pAn8I5tZiIIMSXm4MFopYvovDCEwxOjfYe4SAweSyk9mEYQqOHcAAA",
  "guest-appreciation.webp": "data:image/webp;base64,UklGRnoAAABXRUJQVlA4IG4AAAAwAgCdASoQAAwAA4BaJZgCdAYuRnCXTWmA4ADiYvT6e1fRAxzmyGZ4bYuC0LeKf/UVDWLm8lnBsVmyJNOmX/eUX+y1NZu/d7M00uf3bTyYyX2ocSO8aTx+eGov4GtIqXJ2AGbEvmFBcmMYMCAAAA==",
  "guest-felicitation.webp": "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoQAAsAA4BaJagCdAEUn0OOEegA/ofsQmvikwDC7K1jdYJT4onbWzs09il2O0FL8brccX1dbQ1rjxekpPmOXlonZxawAA==",
  "guest-speaker.webp": "data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAAAwAgCdASoQAAwAA4BaJQBOgCPq33lfDgZwAAD+9ADtOqb5D3sy7fqO43mGklxK+LBKYhV1CV02/uJpXI8SCqaX8suX1Oyv+Jblccss9na+GqTjA4q5ZHxkiCF4kimDOsPAAA==",
  "panel.webp": "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAADwAQCdASoQAAYAA4BaJbACdAYtBHYjCfAA/oNz2XSBImGhMXXvlrvnq8K+uAkk0OXydmmbLXJUcrgaE+4LYeA11af8Uhpw7/UkzyTR4iQAAA==",
  "prize.webp": "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQAAYAA4BaJbACdADyuoIapQAA980vHY/Odnil4XuC3qHPiteLbPAgx8X4vr76p6w1G/Y7xzbnUxW5wCtHE7VOPcvluEG7OwtZfyAA",
  "seminar-gathering.webp": "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQAAwAA4BaJQBOgB6M3NOc8AAA88JQWb0rNx0IWgSEIlr8NQ7fsTmw29xDm2256JtR3DxTi1EjguH21G4u+jdtqoFjErRoqnqoAAAA",
  "seminar-hall.webp": "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAADwAQCdASoQAAsAA4BaJQBOgBtLFzbobRAA/nK0lZ6CkdIrPi0zw64fbmbGfub0Xq5PkUCtGGxQFC0u27xjtAe8oSaeMNtXOhyxWXrmtLLldEnKNi6xQ+VJDRc89gWAAAA=",
  "speaker-presentation.webp": "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAQAgCdASoQAAwAA4BaJaACdAD6mbm03oAAAP7cvFlp/9If5gkvWdnId3qz0AQgKEPE/aUb3bcb9zJTsE60AIbpMRQRedPFITFgGkX62WYj2wa3uWkSpmaBX/Uh+tamAAA=",
  "special-recognition.webp": "data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAABQAgCdASoQAAsAA4BaJbACdH8AFcyOxJ3x5AAA/tIKqckrib55IyGsAmjiSMSturJ6d8zQoyZgxxrEANcclzdI/uv8rVgHmuclFLOg1EJSNAAT8KnWcl92CsiAoAAA",
  "stage-address.webp": "data:image/webp;base64,UklGRnQAAABXRUJQVlA4IGgAAAAQAgCdASoQAAwAA4BaJZACdADiRrs0/eAAAPzs+qbZnjQ8aLkRtvmMqjQQKk0NddtLxurG+X6jq+82zFzfqFM9eQWPwPDyMpbklqDXQvA65ZzrB3xG0vwwEegEoK5aNxdmUXdh3wAAAA==",
  "traditional-welcome.webp": "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQAgCdASoQAAsAA4BaJaACdAEQA22hgvwAAP7xg7tmS3q0h17gndAKegoVjuinHqackE6TZ5rBXcVPRIpq43M2d5BYP4cFCJEjA5AK/THAxHSqJLkoQAAA",
  "training-session-audience.webp": "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAADwAQCdASoQAAwAA4BaJZACdAYrnWEC3AAA/pUPj/xC4YvJjrwAUVcwC5drZA1/Q0XlcCgomljpd8aq+01cileePpEDVGdMtaVNGSAF8o3Yu4nZh1ZsrQzHQmGmAPSvz4YlpEdqUAA=",
};
