IF OBJECT_ID('PasswordResets') IS NULL
CREATE TABLE PasswordResets(tokenHash char(64) NOT NULL PRIMARY KEY,userId uniqueidentifier NOT NULL REFERENCES Users(id),expiresAt datetime2 NOT NULL);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='IX_PasswordResets_User') CREATE INDEX IX_PasswordResets_User ON PasswordResets(userId);
IF OBJECT_ID('RecoveryRequests') IS NULL
CREATE TABLE RecoveryRequests(requestKey char(64) NOT NULL PRIMARY KEY,attempts int NOT NULL,windowStart datetime2 NOT NULL);
