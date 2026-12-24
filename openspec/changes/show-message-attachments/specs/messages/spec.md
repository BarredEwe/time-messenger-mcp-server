## ADDED Requirements

### Requirement: Show message attachments
MCP message results SHALL include available attachment metadata alongside message text, preserving messages without text and the existing display for plain messages.

#### Scenario: Message with files
- **WHEN** a message contains multiple files
- **THEN** each file is identifiable in the result and the caption remains visible

#### Scenario: No caption
- **WHEN** a message has only an attachment
- **THEN** the result identifies the attachment without requiring a separate client

#### Scenario: Attachment card
- **WHEN** a post contains a structured attachment card
- **THEN** its title, text, fields and links are visible

### Requirement: Read one uploaded file
MCP SHALL use the authenticated Time API to return metadata or read a selected file up to 5 MiB, without writing to disk.

#### Scenario: Explicit read
- **WHEN** read_file receives a file ID
- **THEN** it returns metadata and the selected image, UTF-8 text or embedded binary resource

#### Scenario: Metadata only
- **WHEN** metadata_only is true
- **THEN** only file information is requested

#### Scenario: Oversized file
- **WHEN** declared or received size exceeds the limit
- **THEN** no file content is returned
